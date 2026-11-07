import { fanoutRecipients, reminderRecipientOptions, validateRecipientSelection, rows } from '../../shared/tzintukRecipients.ts';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';
import { CONNECTOR_ID, REMINDER_MINUTES, MAX_PENDING_REMINDERS, SETTING_KEYS, isInQuietHours, isWithinWindow } from '../../shared/tzintuk.ts';
import {
  TASK_DESCRIPTION_PREFIX, createRunTzintukTask, updateRunTzintukTaskTime,
  removeYemotTask, disableRunTzintukTask, getTaskData, findTaskByDescription,
} from '../../shared/tzintukTasks.ts';

// אין תקרת משימות קשיחה: בבדיקה ישירה מול הספק אושרו 11 משימות מתוזמנות במקביל.

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const service = base44.asServiceRole;

    const body = await req.json().catch(() => ({}));
    const action = body.action || 'schedule';
    const reject = (error, status = 400) => {
      console.log('[scheduleTzintukReminder] reject', status, error, JSON.stringify({
        action, event_id: body?.event?.event_id, event_start: body?.event?.event_start,
        minutes_before: body?.minutes_before, all_day: body?.event?.all_day,
      }));
      return Response.json({ error }, { status });
    };

    // פיילוט: נדרש שיוך רשימה מפורש שבוצע על ידי מנהל בצד השרת
    const assignRes = await service.entities.TzintukListAssignment.filter({ user_id: user.id }, { limit: 1 });
    const assignment = (assignRes.items || [])[0] || null;
    if (!assignment) {
      return reject('יש להשלים הרשמה עצמאית בהגדרות הצינתוקים באתר.', 403);
    }

    if (action === 'cancel') {
      const ev = body.event || {};
      if (!ev.event_id) return reject('חסר מזהה אירוע');
      const rem = await service.entities.TzintukReminder.filter({ user_id: user.id, event_id: ev.event_id }, { limit: 50 });
      const matches = (rem.items || []).filter((r) =>
        (r.occurrence_id || null) === (ev.occurrence_id || null) &&
        (['pending', 'claimed', 'unknown'].includes(r.status) || (r.status==='cancelled' && r.yemot_sync_status==='unknown'))
      );
      const results = [];
      for (const m of matches) {
        let providerCancelled = true; // אין משימה בימות — ביטול מקומי מספיק
        let providerError = null;
        let taskId=m.yemot_task_id;
        if(!taskId && m.scheduling_path==='yemot' && m.yemot_sync_status==='unknown') {
          const found=await findTaskByDescription(TASK_DESCRIPTION_PREFIX+m.id);
          if(found.ok) {
            taskId=found.taskId;
            await service.entities.TzintukReminder.update(m.id,{yemot_task_id:taskId});
          } else if(!found.resolved) {
            providerCancelled=false;
            providerError='לא ניתן עדיין לאמת אם קיימת משימה אצל הספק';
          }
        }
        if (taskId && m.yemot_sync_status !== 'disabled') {
          // המשימה רצה על שרתי ימות. מחיקה, ואם לא הוכרע — גם השבתה (active=0),
          // ואימות שאין משימה. שני המסלולים נבדקים לפני שמכריזים "לא מוכרע".
          const outcome = await removeYemotTask(taskId);
          if (!outcome.ok) {
            providerCancelled = false;
            providerError = outcome.error;
          }
        }
        // הכוונה של המשתמש היא המקור המחייב: התזכורת מסומנת כמבוטלת גם אם לא אומתה מול הספק,
        // כדי שלא תישלח מהמערכת. הסרת המשימה אצל ימות מושלמת בסנכרון הבא עד לאימות בפועל.
        await service.entities.TzintukReminder.update(m.id, {
          status: 'cancelled',
          yemot_sync_status: providerCancelled ? 'disabled' : 'unknown',
          yemot_sync_error: providerCancelled ? null : String(`ביטול בימות: ${providerError}`).slice(0, 300),
        });
        await service.entities.TzintukLog.create({
          reminder_id: m.id, user_id: user.id, attempt_at: new Date().toISOString(),
          outcome: providerCancelled ? 'cancelled_by_user' : 'yemot_cancel_unknown',
          simulated: true, error_message: providerCancelled ? null : String(providerError || '').slice(0, 300),
        });
        results.push({ id: m.id, cancelled: true, verified: providerCancelled });
      }
      const unverified = results.filter((r) => !r.verified);
      return Response.json({
        success: true,
        cancelled: results.length,
        ...(unverified.length ? { warning: 'התזכורת בוטלה במערכת, אך הסרת המשימה בימות המשיח טרם אומתה — יש להשלים אימות בסנכרון הבא באתר' } : {}),
      });
    }

    const verifiedSettings = await service.entities.TzintukSettings.filter({user_id:user.id},{limit:1});
    const verified = (verifiedSettings.items || [])[0];
    if(!verified || !verified.phone_verified || !verified.list_membership_verified || !verified.service_enabled)
      return reject('יש להשלים הרשמה ואימות טלפון בהגדרות הצינתוקים לפני קביעת תזכורת',403);

    if(/^c[0-9a-f]{64}$/.test(String(body.event?.event_id || ''))) {
      const activePhone=rows(await service.entities.TzintukReminder.filter({user_id:user.id,event_id:body.event.event_id,status:{$in:['pending','claimed','unknown']}},{limit:1}));
      if(activePhone.length) return reject('לאירוע זה כבר יש צינתוקים שנקבעו מהטלפון. בטל אותם לפני קביעת תזכורת חדשה.',409);
    }

    // action = schedule (הפעלה חדשה או שינוי תזכורת קיימת לאותו אירוע, בלי אירוע כפול)
    const ev = body.event || {};
    const minutes = Number(body.minutes_before);
    if (!ev.event_id) return reject('חסר מזהה אירוע');
    if (!REMINDER_MINUTES.includes(minutes)) return reject('זמן ההתראה אינו בין הערכים המותרים');

    // וידוא חי של האירוע מול Google באמצעות החיבור האישי של המשתמש
    const { accessToken } = await service.connectors.getCurrentAppUserConnection(CONNECTOR_ID);
    const calId = ev.calendar_id || 'primary';
    const recipientOptions = await reminderRecipientOptions(service,user.id,calId);
    let requestedRecipients;
    if(body.recipient_ids !== undefined) {
      try { requestedRecipients=validateRecipientSelection(body.recipient_ids,recipientOptions); }
      catch(e) { return reject(e.message,403); }
    }
    const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events/${encodeURIComponent(ev.event_id)}`;
    const gRes = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000) });
    if (!gRes.ok) {
      const t = await gRes.text();
      return Response.json({ error: `אימות האירוע מול Google נכשל (${gRes.status}): ${t.slice(0, 200)}` }, { status: 502 });
    }
    const gEvent = await gRes.json();
    if (gEvent.status === 'cancelled') return Response.json({ error: 'האירוע מבוטל ב-Google' }, { status: 409 });
    if (!(gEvent.start && gEvent.start.dateTime)) return reject('בפיילוט אין תזכורות לאירועי יום שלם');

    // מועד הפגישה נקבע מהמועד המאומת מול Google בלבד — לא מהערך שהגיע בבקשה
    let verifiedStart = gEvent.start.dateTime;
    let verifiedEnd = (gEvent.end && (gEvent.end.dateTime || gEvent.end.date)) || null;
    let verifiedTitle = gEvent.summary || ev.title || null;

    // אירוע חוזר: התצוגה החודשית שולפת מופעים מורחבים (singleEvents), ולכן events.get מחזיר את
    // המופע המאומת עצמו. אם נשלח מזהה מופע של הסדרה כולה — מאתרים את המופע המדויק לפי מועד
    // ההתחלה שהתקבל, ורק בהתאמה מדויקת; אחרת אין תזכורת (עדיף לסרב מאשר לתזמן מועד שגוי).
    if (gEvent.recurrence && gEvent.recurrence.length && ev.occurrence_id) {
      const wantMs = new Date(ev.event_start || '').getTime();
      if (!isFinite(wantMs)) return reject('חסר מועד התחלה של המופע החוזר');
      const from = new Date(wantMs - 36 * 3600000).toISOString();
      const to = new Date(wantMs + 36 * 3600000).toISOString();
      const instUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events/${encodeURIComponent(ev.event_id)}/instances?maxResults=100&orderBy=startTime&timeMin=${encodeURIComponent(from)}&timeMax=${encodeURIComponent(to)}`;
      const iRes = await fetch(instUrl, { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000) });
      if (!iRes.ok) return Response.json({ error: `אימות המופע החוזר מול Google נכשל (${iRes.status})` }, { status: 502 });
      const iData = await iRes.json();
      const hit = (iData.items || []).find((x) => x.status !== 'cancelled' &&
        new Date((x.start && (x.start.dateTime || x.start.date)) || 0).getTime() === wantMs);
      if (!hit) return reject('לא ניתן לאמת את המופע החוזר מול Google — רענן את היומן ונסה שוב', 409);
      verifiedStart = (hit.start && (hit.start.dateTime || hit.start.date)) || verifiedStart;
      verifiedEnd = (hit.end && (hit.end.dateTime || hit.end.date)) || verifiedEnd;
      verifiedTitle = hit.summary || verifiedTitle;
    }

    const startMs = new Date(verifiedStart).getTime();
    if (!isFinite(startMs) || startMs <= Date.now()) return reject('הפגישה כבר עברה');
    const sendAt = new Date(startMs - minutes * 60000).toISOString();
    if (new Date(sendAt).getTime() <= Date.now()) {
      const minutesLeft = Math.floor((startMs - Date.now()) / 60000);
      const leftText = minutesLeft >= 1 ? `בעוד ${minutesLeft} דקות` : 'בעוד פחות מדקה';
      return reject(
        `אין די זמן בין מועד התזכורת למועד הפגישה: הפגישה מתחילה ${leftText}, ובחרת תזכורת ${minutes} דקות לפניה. בחר זמן התראה קצר יותר.`,
        400
      );
    }
    const eventStart = verifiedStart;
    const eventEnd = verifiedEnd;
    const title = verifiedTitle || '(ללא כותרת)';

    // מסלול ימות המשיח: השליחה אינה עוברת עוד דרך ההרצה התקופתית, לכן שעות השקט וחלונות חסומים
    // נבדקים כאן על מועד השליחה המדויק שנקבע (ריצת המשימה בימות אינה יכולה לבדוק אותם בעצמה)
    const stRes = await service.entities.TzintukSettings.filter({ user_id: user.id }, { limit: 1 });
    const settings = (stRes.items || [])[0] || null;
    const horizonISO = new Date(Date.now() + 8 * 86400000).toISOString();
    const winRes = await service.entities.TzintukBlockedWindow.filter({ starts_at: { $lte: horizonISO } }, { limit: 100 });
    const windows = winRes.items || [];
    if (windows.some((w) => isWithinWindow(sendAt, w.starts_at, w.ends_at))) {
      return reject('מועד הצינתוק נופל בחלון חסום (שבת/חג/שעות שקט). בחר זמן התראה אחר.');
    }
    if (settings && isInQuietHours(sendAt, settings.quiet_start, settings.quiet_end)) {
      return reject('מועד הצינתוק נופל בשעות השקט שהגדרת. בחר זמן התראה אחר.');
    }

    const doc = {
      user_id: user.id,
      user_email: user.email,
      calendar_id: calId,
      event_id: ev.event_id,
      occurrence_id: ev.occurrence_id || null,
      event_title: title,
      event_description: gEvent.description || null,
      event_start: eventStart,
      event_end: eventEnd,
      event_location: gEvent.location || ev.location || null,
      all_day: false,
      minutes_before: minutes,
      send_at: sendAt,
      status: 'pending',
      version: gEvent.etag || gEvent.updated || null,
    };

    const existing = await service.entities.TzintukReminder.filter({ user_id: user.id, event_id: ev.event_id }, { limit: 50 });
    const sameOcc = (existing.items || []).find((r) =>
      (r.occurrence_id || null) === (ev.occurrence_id || null) &&
      (r.calendar_id || 'primary')===calId && !r.is_ivr_deferral && !r.recipient_phone && ['pending', 'claimed', 'unknown'].includes(r.status)
    );
    // Calls from older screens preserve the explicit selection, never silently add phones.
    const selectedIds=requestedRecipients ?? sameOcc?.selected_recipient_ids ?? null;
    if(selectedIds) {
      try { validateRecipientSelection(selectedIds,recipientOptions); } catch(e) { return reject(e.message,403); }
      doc.selected_recipient_ids=selectedIds;
      doc.owner_selected=selectedIds.includes('owner');
    }
    // Remove deselected original deliveries before updating this reminder; IVR snoozes remain personal.
    const deselected=(existing.items || []).filter(r=>!r.is_ivr_deferral && r.recipient_id &&
      (r.calendar_id || 'primary')===calId && (r.occurrence_id || null)===(ev.occurrence_id || null) &&
      selectedIds && !selectedIds.includes(r.recipient_id) && ['pending','claimed','unknown'].includes(r.status));
    if(doc.owner_selected===false && sameOcc?.owner_selected!==false && sameOcc?.yemot_sync_status==='unknown' && !sameOcc?.yemot_task_id) return reject('תזמון קודם לטלפון הראשי טרם הוכרע',409);
    if(doc.owner_selected===false && sameOcc?.yemot_task_id) {
      const off=await removeYemotTask(sameOcc.yemot_task_id);
      if(!off.ok) return reject('ביטול התזמון לטלפון הראשי טרם אומת. לא נשמרה בחירה חדשה.',409);
    }
    for(const r of deselected) {
      if(r.yemot_sync_status==='unknown' && !r.yemot_task_id) return reject('תזמון קודם של נמען שהוסר טרם הוכרע',409);
      const off=r.yemot_task_id?await removeYemotTask(r.yemot_task_id):{ok:true};
      if(!off.ok) return reject('ביטול התזמון לנמען שהוסר טרם אומת',409);
      await service.entities.TzintukReminder.update(r.id,{status:'cancelled',yemot_sync_status:'disabled'});
    }
    let reminder;
    if (sameOcc) {
      reminder = await service.entities.TzintukReminder.update(sameOcc.id, doc);
    } else {
      const cnt = await service.entities.TzintukReminder.count({ user_id: user.id, status: 'pending' });
      if (cnt >= MAX_PENDING_REMINDERS) {
        return Response.json({ error: `הגעת למספר המרבי של תזכורות פעילות (${MAX_PENDING_REMINDERS})` }, { status: 429 });
      }
      reminder = await service.entities.TzintukReminder.create(doc);
    }

    if(doc.owner_selected===false) {
      const parent=await service.entities.TzintukReminder.update(reminder.id,{
        scheduling_path:'yemot',yemot_task_id:null,yemot_sync_status:'disabled',yemot_sync_error:null,yemot_scheduled_at:null,
      });
      const recipients=await fanoutRecipients(service,parent);
      const failures=recipients.filter(r=>!r.ok);
      return Response.json({success:true,reminder:parent,recipients,scheduled_in_yemot:!failures.length,
        ...(failures.length?{warning:'חלק מהתזכורות לא תוזמנו: '+failures.map(r=>r.error).join('; ')}:{})});
    }

    // ===== מתגי בטיחות לפני מסירה לספק =====
    // בהדמיה או בעצירה כללית אסור ליצור משימה אצל ימות — היא תשלם צינתוקי אמת במועד שנקבע.
    // התזכורת נשארת במסלול המערכת, שמכבד את אותם מתגים בזמן אמת.
    const stepRes = await service.entities.SystemSetting.list({ limit: 100 });
    const toggles = {};
    (stepRes.items || []).forEach((s) => { if (s.key) toggles[s.key] = s; });
    const stopToggle = toggles[SETTING_KEYS.GLOBAL_STOP];
    const simToggle = toggles[SETTING_KEYS.SIMULATION];
    const simulation = !simToggle || simToggle.is_enabled !== false;
    if ((stopToggle && stopToggle.is_enabled) || simulation) {
      const held = await service.entities.TzintukReminder.update(reminder.id, {
        status: simulation ? 'simulated' : 'pending', scheduling_path: 'yemot', yemot_sync_status: simulation ? null : 'disabled', yemot_sync_error: null, yemot_scheduled_at: null,
      });
      const recipients = await fanoutRecipients(service, held);
      return Response.json({
        recipients, success: true, reminder: held, scheduled_in_yemot: false, simulation,
        warning: stopToggle && stopToggle.is_enabled
          ? 'השירות עצור כרגע (מתג עצירה כללי) — התזכורת נשמרה ולא תישלח עד להפעלה מחדש.'
          : 'מצב הדמיה פעיל — לא נמסרה משימה לימות המשיח והתזכורת תירשם כהדמיה בלבד.',
      });
    }

    // ===== תזמון המשימה בימות המשיח =====
    // עדכון תזכורת שכבר נמסרה → UpdateTask; תזכורת חדשה → CreateTask.
    // התיאור הייחודי (Tzrem:<id>) מאפשר פענוח לאחר timeout במקום יצירה עיוורת נוספת.
    const description = `${TASK_DESCRIPTION_PREFIX}${reminder.id}`;
    const prevTaskId = sameOcc && sameOcc.yemot_task_id && sameOcc.yemot_sync_status !== 'disabled'
      ? sameOcc.yemot_task_id : null;
    // safeForBase44 = הוכח מול הספק שאין משימה פעילה, ולכן מסירת השליחה למערכת אינה יוצרת כפילות.
    // כל תוצאה לא מוכרעת משאירה את התזכורת בבעלות מסלול ימות וחסומה בשני המסלולים עד לבירור.
    let sync = { ok: false, inconclusive: true, safeForBase44: false, error: null, taskId: null };

    // דחייה מוכרעת מהספק עקב מכסה/מגבלה: לא מעבירים את השליחה למסלול המערכת,
    // כדי שלא יישלח צינתוק מהמערכת כשייתכן שמועד התזמון עדיין תפוס אצל הספק.
    const quotaRejected = (msg) => /מקסימום|מגביל|מכסה|תפוס|אין מקום|limit|quota|maximum|full/i.test(String(msg || ''));
    const fromCreate = (rec) => (rec.ok
      ? { ok: true, taskId: rec.taskId }
      : {
        ok: false,
        inconclusive: !!rec.inconclusive,
        safeForBase44: false,
        quota: !rec.inconclusive && quotaRejected(rec.error),
        error: rec.error,
        taskId: null,
      });

    if (prevTaskId && sameOcc?.owner_selected !== false) {
      const exists = await getTaskData(prevTaskId);
      if (exists.inconclusive) {
        sync = { ok: false, inconclusive: true, safeForBase44: false, error: exists.error, taskId: prevTaskId };
      } else if (exists.ok && Number(exists.data.active) === 1) {
        const up = await updateRunTzintukTaskTime(prevTaskId, sendAt);
        if (up.ok) {
          sync = { ok: true, taskId: prevTaskId };
        } else if (up.inconclusive) {
          sync = { ok: false, inconclusive: true, safeForBase44: false, error: up.error, taskId: prevTaskId };
        } else {
          // עדכון נכשל באופן מוכרע — המשימה נשארה במועד הישן ואסור להעביר את השליחה למערכת
          // לפני שהיא הושבתה בפועל, אחרת יישלחו שני צינתוקים לאותו אירוע
          const off = await disableRunTzintukTask(prevTaskId);
          sync = off.ok
            ? { ok: false, inconclusive: false, safeForBase44: false, error: `עדכון בימות נכשל והמשימה הקודמת הושבתה: ${up.error}`, taskId: null }
            : { ok: false, inconclusive: true, safeForBase44: false, error: `${up.error}; השבתה: ${off.error}`, taskId: prevTaskId };
        }
      } else {
        // המשימה נמחקה/הושבתה בימות — אין משימה פעילה, מותר ליצור חדשה
        const rec = await createRunTzintukTask({ description, sendAtISO: sendAt, list: assignment.yemot_list });
        sync = fromCreate(rec);
      }
    } else {
      const rec = await createRunTzintukTask({ description, sendAtISO: sendAt, list: assignment.yemot_list });
      sync = fromCreate(rec);
    }

    // שמירת תוצאת הסנכרון לצד התזכורת: "תוזמן" מוצג רק לאחר אישור ואימות הספק.
    // תוצאה לא מוכרעת נשארת בבעלות ימות (scheduling_path=yemot + yemot_sync_status=unknown),
    // וכך גם dispatchTzintukReminders וגם הסנכרון חוסמים שליחה כפולה עד לבירור אמין.
    const reminderPatch = {
      scheduling_path: 'yemot',
      yemot_scheduled_at: sync.ok ? sendAt : null,
      yemot_sync_status: sync.ok ? 'ok' : (sync.inconclusive ? 'unknown' : 'error'),
      yemot_sync_error: sync.ok ? null : String(sync.error || '').slice(0, 300),
    };
    if (sync.ok) reminderPatch.yemot_task_id = sync.taskId;
    const updated = await service.entities.TzintukReminder.update(reminder.id, reminderPatch);

    await service.entities.TzintukLog.create({
      reminder_id: reminder.id, user_id: user.id, attempt_at: new Date().toISOString(),
      outcome: sync.ok ? (sameOcc ? 'yemot_task_updated' : 'yemot_task_created') : (sync.inconclusive ? 'yemot_sync_unknown' : 'yemot_sync_failed'),
      simulated: true, error_message: sync.ok ? null : reminderPatch.yemot_sync_error,
    });

    const recipients = await fanoutRecipients(service, updated);
    return Response.json({
      recipients, success: true,
      ...(recipients.some(r=>!r.ok)?{warning:'חלק מהנמענים לא תוזמנו: '+recipients.filter(r=>!r.ok).map(r=>r.error).join('; ')}:{}),
      reminder: updated,
      scheduled_in_yemot: sync.ok,
      yemot_sync_status: reminderPatch.yemot_sync_status,
      ...(sync.ok ? {} : { warning: sync.quota
        ? `הספק דחה את התזמון: ${reminderPatch.yemot_sync_error}. התזכורת נשמרה ולא תישלח כפול — נסה שוב לאחר שאחת התזכורות המתוזמנות תבוצע או תבוטל.`
        : sync.inconclusive
          ? 'התזמון בימות המשיח לא אומת (לא מוכרע) — התזכורת מוחזקת ולא תישלח כפול; המערכת תפענח מול הספק אוטומטית'
          : `התזמון בימות נכשל: ${reminderPatch.yemot_sync_error}. לא נקבעה שליחה חלופית. יש לנסות לתזמן שוב.` }),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}