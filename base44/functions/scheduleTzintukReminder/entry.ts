import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';
import { CONNECTOR_ID, REMINDER_MINUTES, MAX_PENDING_REMINDERS } from '../../shared/tzintuk.ts';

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
    if (!(assignRes.items || []).length) {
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
      for (const m of matches) {
        await service.entities.TzintukReminder.update(m.id, { status: 'cancelled' });
        await service.entities.TzintukLog.create({
          reminder_id: m.id, user_id: user.id, attempt_at: new Date().toISOString(),
          outcome: 'cancelled_by_user', simulated: true,
        });
      }
      return Response.json({ success: true, cancelled: matches.length });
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
      reminder = await service.entities.TzintukReminder.create(doc);
    }
    await service.entities.TzintukLog.create({
      reminder_id: reminder.id, user_id: user.id, attempt_at: new Date().toISOString(),
      outcome: sameOcc ? 'rescheduled' : 'scheduled', simulated: true,
    });
    return Response.json({ success: true, reminder });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}