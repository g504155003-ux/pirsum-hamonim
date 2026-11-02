import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';

const CONNECTOR_ID = '6ad167cfe53c852bbc3415c6';

// עדכון אירוע קיים ביומן הראשי של המשתמש המחובר: כותרת, מועד התחלה/סיום, יום שלם ומיקום.
// שאר שדות האירוע (תיאור, משתתפים, חזרתיות) נשמרים כפי שהם ב-Google.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const eventId = String(body.event_id || '').trim();
    const title = (body.title || '').trim();
    const allDay = !!body.allDay;
    if (!eventId) return Response.json({ error: 'חסר מזהה אירוע' }, { status: 400 });
    if (!title) return Response.json({ error: 'חובה להזין כותרת לאירוע' }, { status: 400 });
    if (!body.start) return Response.json({ error: 'חובה להזין תאריך/שעת התחלה' }, { status: 400 });

    const calendarId = body.calendar_id || 'primary';
    const { accessToken } = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID);

    const eventBody = {
      summary: title,
      location: (body.location || '').trim(),
      start: allDay ? { date: body.start } : { dateTime: body.start },
      end: allDay
        ? { date: body.end || body.start }
        : { dateTime: body.end || body.start },
    };

    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(eventBody),
        signal: AbortSignal.timeout(15000),
      }
    );

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return Response.json(
        { error: `עדכון האירוע ב-Google נכשל (${res.status}): ${String(text).slice(0, 200)}` },
        { status: res.status }
      );
    }

    const e = await res.json();
    return Response.json({
      success: true,
      event: {
        id: e.id,
        title: e.summary || '(ללא כותרת)',
        start: (e.start && (e.start.dateTime || e.start.date)) || null,
        end: (e.end && (e.end.dateTime || e.end.date)) || null,
        location: e.location || null,
        htmlLink: e.htmlLink || null,
        allDay: !!(e.start && e.start.date && !e.start.dateTime),
      },
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}