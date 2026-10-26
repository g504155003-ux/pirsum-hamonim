import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';
import { CONNECTOR_ID, REMINDER_MINUTES, MAX_PENDING_REMINDERS, SETTING_KEYS, isInQuietHours, isWithinWindow } from '../../shared/tzintuk.ts';
import {
  TASK_DESCRIPTION_PREFIX, createRunTzintukTask, updateRunTzintukTaskTime,
  deleteRunTzintukTask, disableRunTzintukTask, getTaskData,
} from '../../shared/tzintukTasks.ts';

// מגבלת הספק: עד 10 משימות פעילות בכל מערכת — נשמר רפיון של 2
const MAX_YEMOT_ACTIVE_TASKS = 8;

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
      return reject('השירות פעיל כרגע למשתמשי הניסיון בלבד. נדרש שיוך רשימת צינתוקים על ידי מנהל.', 403);
    }

    if (action === 'cancel') {
      const ev = body.event || {};
      if (!ev.event_id) return reject('חסר מזהה אירוע');
      const rem = await service.entities.TzintukReminder.filter({ user_id: user.id, event_id: ev.event_id }, { limit: 50 });
      const matches = (rem.items || []).filter((r) =>
        (r.occurrence_id || null) === (ev.occurrence_id || null) &&
        ['pending', 'claimed', 'unknown'].includes(r.status)
      );
      const results = [];
      for (const m of matches) {
        let providerCancelled = true; // אין משימה בימות — ביטול מקומי מספיק
        let providerError = null;
        if (m.yemot_task_id && m.yemot_sync_status !== 'disabled') {
          // המשימה רצה על שרתי ימות — חובה להסיר שם, עם אימות הצלחה
          let outcome = await deleteRunTzintukTask(m.yemot_task_id);
          if (!outcome.ok && !outcome.inconclusive) {
            // מחיקה נכשלה — ניסיון השבתה (active=0) כגיבוי
            outcome = await disableRunTzintukTask(m.yemot_task_id);
          }
          if (outcome.ok) {
            providerCancelled = true;
          } else {
            providerCancelled = false;
            providerError = outcome.error;
          }
        }
        if (providerCancelled) {
          await service.entities.TzintukReminder.update(m.id, {
            status: 'cancelled', yemot_sync_status: 'disabled', yemot_sync_error: null,
          });
          await service.entities.TzintukLog.create({
            reminder_id: m.id, user_id: user.id, attempt_at: new Date().toISOString(),
            outcome: 'cancelled_by_user', simulated: true,
          });
          results.push({ id: m.id, cancelled: true });
        } else {
          // לא מוכרע מול הספק — לא מסומן מבוטל, כדי שהמערכת תמשיך לפענח את מצב המשימה
          await service.entities.TzintukReminder.update(m.id, {
            yemot_sync_status: 'unknown', yemot_sync_error: `ביטול בימות: ${providerError}`,
          });
          await service.entities.TzintukLog.create({
            reminder_id: m.id, user_id: user.id, attempt_at: new Date().toISOString(),
            outcome: 'yemot_cancel_unknown', simulated: true, error_message: providerError,
          });
          results.push({ id: m.id, cancelled: false, error: providerError });
        }
      }
      const failed = results.filter((r) => !r.cancelled);
      return Response.json({
        success: true,
        cancelled: results.filter((r) => r.cancelled).length,
        ...(failed.length ? { warning: 'ביטול המשימה בימות המשיח לא אומת — נסה שוב בעוד רגע', failures: failed } : {}),
      });
    }

    // action = schedule (הפעלה חדשה או שינוי תזכורת קיימת לאותו אירוע, בלי אירוע כפול)
    const ev = body.event || {};
    const minutes = Number(body.minutes_before);
    if (!ev.event_id || !ev.event_start) return reject('חסר מזהה אירוע או מועד התחלה');
    if (!REMINDER_MINUTES.includes(minutes)) return reject('זמן ההתראה אינו בין הערכים המותרים');
    if (ev.all_day) return reject('בפיילוט אין תזכורות לאירועי יום שלם');
    const startMs = new Date(ev.event_start).getTime();
    if (!isFinite(startMs) || startMs <= Date.now()) return reject('הפגישה כבר עברה');
    const sendAt = new Date(startMs - minutes * 60000).toISOString();
    if (new Date(sendAt).getTime() <= Date.now()) {
      return reject('מועד השליחה כבר עבר — בחר זמן התראה קצר יותר');
    }

    // וידוא חי של האירוע מול Google באמצעות החיבור האישי של המשתמש
    const { accessToken } = await service.connectors.getCurrentAppUserConnection(CONNECTOR_ID);
    const calId = ev.calendar_id || 'primary';
    const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events/${encodeURIComponent(ev.event_id)}`;
    const gRes = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000) });
    if (!gRes.ok) {
      const t = await gRes.text();
      return Response.json({ error: `אימות האירוע מול Google נכשל (${gRes.status}): ${t.slice(0, 200)}` }, { status: 502 });
    }
    const gEvent = await gRes.json();
    if (gEvent.status === 'cancelled') return Response.json({ error: 'האירוע מבוטל ב-Google' }, { status: 409 });

    // בפיילוט: תזכורת למופע נבחר בלבד (לא לסדרה שלמה)
    const isRecurring = !!(gEvent.recurrence && gEvent.recurrence.length);
    const useOccurrence = isRecurring && ev.occurrence_id;
    const eventStart = useOccurrence ? ev.event_start : ((gEvent.start && (gEvent.start.dateTime || gEvent.start.date)) || ev.event_start);
    const eventEnd = useOccurrence ? (ev.event_end || null) : ((gEvent.end && (gEvent.end.dateTime || gEvent.end.date)) || ev.event_end);
    const title = (useOccurrence ? ev.title : (gEvent.summary || ev.title)) || '(ללא כותרת)';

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
      ['pending', 'claimed', 'unknown'].includes(r.status)
    );
    let reminder;
    if (sameOcc) {
      reminder = await service.entities.TzintukReminder.update(sameOcc.id, doc);
    } else {
      const cnt = await service.entities.TzintukReminder.count({ user_id: user.id, status: 'pending' });
      if (cnt >= MAX_PENDING_REMINDERS) {
        return Response.json({ error: `הגעת למספר המרבי של תזכורות פעילות (${MAX_PENDING_REMINDERS})` }, { status: 429 });
      }
      // מגבלת הספק: עד 10 משימות פעילות בכל המערכת — נשמר רפיון
      const activeTasks = await service.entities.TzintukReminder.count({
        status: 'pending', yemot_sync_status: 'ok',
      });
      if (activeTasks >= MAX_YEMOT_ACTIVE_TASKS) {
        return Response.json({ error: 'מגבלת התזמון בימות המשיח מלאה כרגע. נסה שוב מאוחר יותר.' }, { status: 429 });
      }
      reminder = await service.entities.TzintukReminder.create(doc);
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
        scheduling_path: 'base44', yemot_sync_status: null, yemot_sync_error: null, yemot_scheduled_at: null,
      });
      return Response.json({
        success: true, reminder: held, scheduled_in_yemot: false, simulation,
        warning: stopToggle && stopToggle.is_enabled
          ? 'השירות עצור כרגע (מתג עצירה כללי) — התזכורת נשמרה ולא תישלח עד להפעלה מחדש.'
          : 'מצב הדמיה פעיל — לא נמסרה משימה לימות המשיח והתזכורת תירשם כהדמיה בלבד.',
      });
    }

    // ===== תזמון המשימה בימות המשיח =====
    // עדכון תזכורת שכבר נמסרה → UpdateTask; תזכורת חדשה → CreateTask.
    // התיאור הייחודי (Tzrem:<id>) מאפשר פענוח לאחר timeout במקום יצירה עיוורת נוספת.
    const description = `${TASK_DESCRIPTION_PREFIX}${reminder.id}`;
    let sync;
    if (sameOcc && sameOcc.yemot_task_id && sameOcc.yemot_sync_status !== 'disabled') {
      // וידוא שהמשימה קיימת בפועל לפני עדכון (מגן מפני מחיקה ידנית בממשק ימות)
      const exists = await getTaskData(sameOcc.yemot_task_id);
      if (exists.ok && Number(exists.data.active) === 1) {
        const up = await updateRunTzintukTaskTime(sameOcc.yemot_task_id, sendAt);
        sync = up.ok
          ? { ok: true, taskId: sameOcc.yemot_task_id }
          : { ok: false, taskId: sameOcc.yemot_task_id, inconclusive: up.inconclusive, error: up.error };
      } else if (exists.inconclusive) {
        sync = { ok: false, taskId: sameOcc.yemot_task_id, inconclusive: true, error: exists.error };
      } else {
        // המשימה נמחקה בימות — יוצרים חדשה
        sync = await createRunTzintukTask({ description, sendAtISO: sendAt, list: assignment.yemot_list });
      }
    } else {
      sync = await createRunTzintukTask({ description, sendAtISO: sendAt, list: assignment.yemot_list });
    }

    // שמירת תוצאת הסנכרון לצד התזכורת: "תוזמן" מוצג רק לאחר אישור ואימות הספק.
    // בכשל התזכורת חוזרת למסלול המערכת (שהוא שמכבד את המתגים בזמן אמת) כדי שלא תיפול בין הכיסאות.
    const reminderPatch = {
      scheduling_path: sync.ok ? 'yemot' : 'base44',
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

    return Response.json({
      success: true,
      reminder: updated,
      scheduled_in_yemot: sync.ok,
      yemot_sync_status: reminderPatch.yemot_sync_status,
      ...(sync.ok ? {} : { warning: sync.inconclusive
        ? 'תזמון המשימה בימות לא אומת (לא מוכרע) — המערכת תפענח בהמשך ובינתיים התזכורת לא תישלח כפול'
        : `התזמון בימות נכשל: ${reminderPatch.yemot_sync_error}. התזכורת תישלח דרך המערכת.` }),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}