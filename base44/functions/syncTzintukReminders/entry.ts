import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';
import { CONNECTOR_ID, SETTING_KEYS } from '../../shared/tzintuk.ts';
import {
  TASK_DESCRIPTION_PREFIX, getTaskData, findTaskByDescription, createRunTzintukTask,
  updateRunTzintukTaskTime, removeYemotTask, timeMatches, getTaskLogs,
} from '../../shared/tzintukTasks.ts';

// הסרת המשימה מהתזמון בימות לאחר שהאירוע בוטל ב-Google
async function cancelYemotTask(r) {
  if (r.scheduling_path !== 'yemot' || !r.yemot_task_id) return {};
  const outcome = await removeYemotTask(r.yemot_task_id);
  if (outcome.ok) return { yemot_sync_status: 'disabled', yemot_sync_error: null };
  return {
    yemot_sync_status: 'unknown',
    yemot_sync_error: String(outcome.error || '').slice(0, 300),
  };
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const service = base44.asServiceRole;

    const rem = await service.entities.TzintukReminder.filter({ user_id: user.id, status: 'pending' }, { limit: 50, sort: 'send_at' });
    const reminders = (rem.items || []).filter(r=>!r.phone_google_pending);

    // ביטולים שהסרת המשימה שלהם מול ימות לא הוכרעה — משלימים עד לאימות בפועל
    const cancRes = await service.entities.TzintukReminder.filter(
      { user_id: user.id, status: 'cancelled', yemot_sync_status: 'unknown', yemot_task_id: { $exists: true, $ne: null } },
      { limit: 20 }
    );
    const cancelledPending = cancRes.items || [];
    if (reminders.length === 0 && cancelledPending.length === 0) {
      return Response.json({ success: true, complete: true, checked: 0, results: [] });
    }

    // ===== פענוח ביצוע משימות ימות המשיח =====
    // משימה שאינה פעילה אינה הוכחה שהספק ביצע אותה: ייתכן שהיא נמחקה או מעולם לא נוצרה.
    // ההוכחה היחידה היא רישום הפעלה ביומן המשימות (GetTasksLogs) — בלי רישום אין טענת שליחה.
    const toggleRes = await service.entities.SystemSetting.filter(
      { key: { $in: [SETTING_KEYS.GLOBAL_STOP, SETTING_KEYS.SIMULATION, SETTING_KEYS.BILLING_STOP] } },
      { limit: 10 }
    );
    const toggles = {};
    (toggleRes.items || []).forEach((s) => { if (s.key) toggles[s.key] = s; });
    const stopOn = !!(toggles[SETTING_KEYS.GLOBAL_STOP] && toggles[SETTING_KEYS.GLOBAL_STOP].is_enabled) ||
      !!(toggles[SETTING_KEYS.BILLING_STOP] && toggles[SETTING_KEYS.BILLING_STOP].is_enabled);
    const simToggle = toggles[SETTING_KEYS.SIMULATION];
    const simulation = !simToggle || simToggle.is_enabled !== false;
    const canSchedule = !stopOn && !simulation;

    const results = [];
    for (const c of cancelledPending) {
      const o = await removeYemotTask(c.yemot_task_id);
      if (o.ok) {
        await service.entities.TzintukReminder.update(c.id, { yemot_sync_status: 'disabled', yemot_sync_error: null });
      }
      results.push({ reminder_id: c.id, outcome: o.ok ? 'cancel_completed' : 'cancel_pending' });
    }

    const handled = new Set();
    for (const r of reminders) {
      if(r.recipient_list && !r.yemot_task_id && r.yemot_sync_status==='unknown' && /^c[0-9a-f]{64}$/.test(r.event_id)) continue;
      if(r.owner_selected===false && !r.recipient_phone) continue;
      // תזמון שלא הוכרע מול הספק ואין לו מזהה משימה: מחפשים לפי התיאור הייחודי.
      // רק קריאה מוצלחת של רשימת המשימות (resolved) מוכיחה שאין משימה — timeout משאיר חסום.
      if (!r.yemot_task_id && r.yemot_sync_status === 'unknown') {
        const found = await findTaskByDescription(`${TASK_DESCRIPTION_PREFIX}${r.id}`);
        if (!found.resolved) {
          results.push({ reminder_id: r.id, outcome: 'yemot_unresolved' });
          continue;
        }
        if (found.ok) {
          await service.entities.TzintukReminder.update(r.id, {
            scheduling_path: 'yemot', yemot_task_id: found.taskId, yemot_sync_status: 'ok', yemot_sync_error: null,
          });
          results.push({ reminder_id: r.id, event_id: r.event_id, outcome: 'yemot_task_recovered' });
          continue;
        }
        // הוכח שאין משימה אצל הספק: משחזרים תזמון אם השירות פנוי, אחרת מחזירים למסלול המערכת
        const asgRes0 = await service.entities.TzintukListAssignment.filter({ user_id: r.user_id }, { limit: 1 });
        const asg0 = (asgRes0.items || [])[0] || null;
        if (canSchedule && asg0 && asg0.yemot_list) {
          const rec = await createRunTzintukTask({
            description: `${TASK_DESCRIPTION_PREFIX}${r.id}`, sendAtISO: r.send_at, list: r.recipient_list || asg0.yemot_list,
          });
          await service.entities.TzintukReminder.update(r.id, {
            scheduling_path: 'yemot',
            yemot_task_id: rec.ok ? rec.taskId : null,
            yemot_sync_status: rec.ok ? 'ok' : (rec.inconclusive ? 'unknown' : 'error'),
            yemot_sync_error: rec.ok ? null : String(rec.error || '').slice(0, 300),
            yemot_scheduled_at: rec.ok ? r.send_at : null,
          });
          results.push({ reminder_id: r.id, outcome: rec.ok ? 'yemot_rescheduled' : (rec.inconclusive ? 'yemot_unresolved' : 'yemot_reschedule_failed') });
        } else {
          await service.entities.TzintukReminder.update(r.id, {
            scheduling_path: 'yemot', yemot_sync_status: 'disabled',
            yemot_sync_error: 'אין משימה פעילה בימות — התזכורת נשארה בהמתנה ללא שליחה חלופית',
          });
          results.push({ reminder_id: r.id, outcome: 'yemot_fallback' });
        }
        continue;
      }
      if (r.scheduling_path !== 'yemot' || !r.yemot_task_id) continue;
      const t = await getTaskData(r.yemot_task_id);
      if (!t.ok && t.inconclusive) continue;
      // ימות משאירה active=1 גם אחרי שהמשימה רצה בפועל (status=END + lastRun).
      // סימני ריצה גוברים על active — אחרת תזכורת שבוצעה נשארת "ממתין" לנצח.
      const ranAlready = t.ok && (Number(t.data.active) === 0
        || String(t.data.status || '').toUpperCase() === 'END'
        || !!t.data.lastRun);
      const stillActive = t.ok && Number(t.data.active) === 1 && !ranAlready;
      const runWindowPassed = Date.now() >= new Date(r.send_at).getTime() + 5 * 60000;
      if (stillActive) {
        // עדכון זמן שלא הוכרע: משווים למועד שנקבע ומתקנים רק כשקיים פער
        if (r.yemot_sync_status === 'unknown') {
          if (timeMatches(t.data, r.send_at)) {
            await service.entities.TzintukReminder.update(r.id, {
              yemot_sync_status: 'ok', yemot_sync_error: null, yemot_scheduled_at: r.send_at,
            });
            results.push({ reminder_id: r.id, outcome: 'yemot_sync_confirmed' });
          } else {
            const up = await updateRunTzintukTaskTime(r.yemot_task_id, r.send_at);
            await service.entities.TzintukReminder.update(r.id, {
              yemot_sync_status: up.ok ? 'ok' : (up.inconclusive ? 'unknown' : 'error'),
              yemot_sync_error: up.ok ? null : String(up.error || '').slice(0, 300),
              ...(up.ok ? { yemot_scheduled_at: r.send_at } : {}),
            });
            results.push({ reminder_id: r.id, outcome: up.ok ? 'yemot_time_aligned' : (up.inconclusive ? 'yemot_unresolved' : 'yemot_align_failed') });
          }
        }
        continue;
      }
      // משימה שסימנה ריצה נבדקת מול יומן המשימות מיד — גם לפני "בשלות" החלון,
      // כי הספק מבצע בשניות שלמות של הדקה ולכן יכול לרוץ שניות ספורות לפני send_at.
      if (ranAlready || runWindowPassed) {
        // מועד השליחה עבר — בודקים ביומן המשימות מה קרה בפועל. בלי רישום אין טענת ביצוע.
        const lg = await getTaskLogs(r.yemot_task_id);
        const last = lg.resolved && lg.logs.length
          ? [...lg.logs].sort((a, b) => String(a.ts).localeCompare(String(b.ts))).pop()
          : null;
        if (last && Number(last.succeeded) === 1) {
          await service.entities.TzintukReminder.update(r.id, {
            status: 'sent', sent_at: new Date().toISOString(),
            yemot_sync_status: 'ok', yemot_sync_error: null, provider_error: null,
          });
          await service.entities.TzintukLog.create({
            reminder_id: r.id, user_id: r.user_id, attempt_at: new Date().toISOString(),
            outcome: 'yemot_task_executed', simulated: false,
          });
          handled.add(r.id);
          results.push({ reminder_id: r.id, event_id: r.event_id, outcome: 'yemot_executed' });
          continue;
        }
        if (last) {
          const err = String(last.error_message || 'המשימה נכשלה אצל הספק').slice(0, 300);
          await service.entities.TzintukReminder.update(r.id, {
            status: 'failed', provider_error: err, yemot_sync_status: 'error', yemot_sync_error: err,
          });
          await service.entities.TzintukLog.create({
            reminder_id: r.id, user_id: r.user_id, attempt_at: new Date().toISOString(),
            outcome: 'yemot_task_failed', simulated: false, error_message: err,
          });
          results.push({ reminder_id: r.id, event_id: r.event_id, outcome: 'yemot_failed' });
          continue;
        }
        const reason = lg.resolved
          ? 'אין רישום הפעלה ביומן המשימות — לא ידוע אם הצינתוק בוצע'
          : `בדיקת יומן המשימות נכשלה: ${String(lg.error || '').slice(0, 200)}`;
        await service.entities.TzintukReminder.update(r.id, { status: 'unknown', provider_error: reason });
        await service.entities.TzintukLog.create({
          reminder_id: r.id, user_id: r.user_id, attempt_at: new Date().toISOString(),
          outcome: 'yemot_result_unknown', simulated: false, error_message: reason,
        });
        results.push({ reminder_id: r.id, event_id: r.event_id, outcome: 'yemot_result_unknown' });
        continue;
      }

      // המשימה הוסרה/הושבתה לפני מועד השליחה. אם השירות פעיל — משחזרים אותה אצל הספק;
      // אחרת (עצירה/כיבוי שירות) מחזירים למסלול המערכת, שמכבד את המתגים בזמן אמת.
      const asgRes = await service.entities.TzintukListAssignment.filter({ user_id: r.user_id }, { limit: 1 });
      const asg = (asgRes.items || [])[0] || null;
      if (canSchedule && asg && asg.yemot_list) {
        const rec = await createRunTzintukTask({
          description: `${TASK_DESCRIPTION_PREFIX}${r.id}`, sendAtISO: r.send_at, list: r.recipient_list || asg.yemot_list,
        });
        await service.entities.TzintukReminder.update(r.id, {
          scheduling_path: 'yemot',
          yemot_task_id: rec.ok ? rec.taskId : null,
          yemot_sync_status: rec.ok ? 'ok' : (rec.inconclusive ? 'unknown' : 'error'),
          yemot_sync_error: rec.ok ? null : String(rec.error || '').slice(0, 300),
          yemot_scheduled_at: rec.ok ? r.send_at : null,
        });
        results.push({ reminder_id: r.id, event_id: r.event_id, outcome: rec.ok ? 'yemot_rescheduled' : 'yemot_reschedule_failed' });
        continue;
      }
      await service.entities.TzintukReminder.update(r.id, {
        scheduling_path: 'yemot', yemot_sync_status: 'disabled',
        yemot_sync_error: 'המשימה בימות הושבתה — התזכורת הוחזרה למסלול המערכת',
      });
      results.push({ reminder_id: r.id, event_id: r.event_id, outcome: 'yemot_fallback' });
    }

    // אין תזכורות פעילות לבדיקה מול היומן — רק השלמת ביטולים
    if (reminders.length === 0) {
      return Response.json({ success: true, complete: true, checked: results.length, results });
    }

    const { accessToken } = await service.connectors.getCurrentAppUserConnection(CONNECTOR_ID);
    const now = new Date();
    const nowISO = now.toISOString();
    const timeMin = nowISO;
    const timeMax = new Date(now.getTime() + 60 * 86400000).toISOString();

    // שליפת רשימה מלאה (pagination) — רק רשימה שהושלמה מאפשרת להסיק חוסר נוכחות
    const calendarIds = [...new Set(reminders.map((r) => r.calendar_id || 'primary'))];
    const idMap = {};
    let listComplete = true;
    for (const calId of calendarIds) {
      let pageToken = null;
      for (let page = 0; page < 3; page++) {
        let url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calId)}/events?singleEvents=true&orderBy=startTime&maxResults=250&timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}`;
        if (pageToken) url += `&pageToken=${encodeURIComponent(pageToken)}`;
        let lRes;
        try {
          lRes = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000) });
        } catch {
          listComplete = false;
          break;
        }
        if (!lRes.ok) { listComplete = false; break; }
        const lData = await lRes.json();
        (lData.items || []).forEach((e) => { idMap[e.id] = e; });
        if (lData.nextPageToken) { pageToken = lData.nextPageToken; } else { break; }
      }
    }

    let allVerified = true;
    const targets = reminders.slice(0, 30).filter((r) => !handled.has(r.id));
    for (let i = 0; i < targets.length; i += 6) {
      const batch = targets.slice(i, i + 6);
      const settled = await Promise.allSettled(batch.map(async (r) => {
        const targetId = r.occurrence_id || r.event_id;
        let res;
        try {
          res = await fetch(
            `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(r.calendar_id || 'primary')}/events/${encodeURIComponent(targetId)}`,
            { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000) }
          );
        } catch (e) {
          return { r, kind: 'error', message: e.message };
        }
        if (res.status === 200) {
          const g = await res.json();
          if (g.status === 'cancelled') {
            // ביטול מאומת: האירוע עצמו מדווח מבוטל מול Google — וגם המשימה בימות מוסרת
            const yPatch = await cancelYemotTask(r);
            await service.entities.TzintukReminder.update(r.id, { status: 'cancelled', last_sync_state: 'ok', verified_at: nowISO, ...yPatch });
            return { r, kind: 'cancelled' };
          }
          const gStart = (g.start && (g.start.dateTime || g.start.date)) || null;
          const patch = { last_sync_state: 'ok', verified_at: nowISO };
          let changed = false;
          if (gStart && gStart !== r.event_start) {
            const sMs = new Date(gStart).getTime();
            if (isFinite(sMs)) {
              patch.event_start = gStart;
              patch.send_at = new Date(sMs - r.minutes_before * 60000).toISOString();
              patch.event_end = (g.end && (g.end.dateTime || g.end.date)) || r.event_end;
              patch.event_title = g.summary || r.event_title;
              patch.event_location = g.location || null;
              changed = true;
            }
          }
          patch.event_title = g.summary || 'פגישה';
          patch.event_description = g.description || null;
          if ((g.location || null) !== (r.event_location || null)) {
            patch.event_location = g.location;
            changed = true;
          }
          // האירוע זז — חובה לעדכן את מועד המשימה אצל ימות, ולא רק במערכת
          if (changed && r.scheduling_path === 'yemot' && r.yemot_task_id) {
            const up = await updateRunTzintukTaskTime(r.yemot_task_id, patch.send_at || r.send_at);
            patch.yemot_sync_status = up.ok ? 'ok' : (up.inconclusive ? 'unknown' : 'error');
            patch.yemot_sync_error = up.ok ? null : String(up.error || '').slice(0, 300);
            if (up.ok) patch.yemot_scheduled_at = patch.send_at;
          }
          if (g.etag) patch.version = g.etag;
          await service.entities.TzintukReminder.update(r.id, patch);
          return { r, kind: changed ? 'updated' : 'ok' };
        }
        if (res.status === 404 || res.status === 410) {
          const presentInList = !!idMap[targetId] || !!idMap[r.event_id];
          if (listComplete && !presentInList) {
            const yPatch = await cancelYemotTask(r);
            await service.entities.TzintukReminder.update(r.id, { status: 'cancelled', last_sync_state: 'ok', verified_at: nowISO, ...yPatch });
            return { r, kind: 'cancelled' };
          }
          await service.entities.TzintukReminder.update(r.id, { last_sync_state: 'unverified', verified_at: nowISO });
          return { r, kind: 'unverified' };
        }
        // שגיאת גישה/תוצאה חלקית — אין לפרש כביטול
        return { r, kind: 'error', message: `HTTP ${res.status}` };
      }));
      for (const s of settled) {
        if (s.status === 'fulfilled') {
          results.push({ reminder_id: s.value.r.id, event_id: s.value.r.event_id, outcome: s.value.kind });
          if (s.value.kind === 'error' || s.value.kind === 'unverified') allVerified = false;
        } else {
          allVerified = false;
          results.push({ outcome: 'error', message: s.reason && s.reason.message });
        }
      }
    }

    return Response.json({ success: true, complete: listComplete && allVerified, checked: results.length, results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}