import { googleEmailReminder, validateGoogleEmailMinutes } from '../../shared/googleEmailReminder.ts';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';

const CONNECTOR_ID = '6ad167cfe53c852bbc3415c6';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const title = (body.title || '').trim();
    const allDay = !!body.allDay;
    if (!title) return Response.json({ error: 'חובה להזין כותרת לאירוע' }, { status: 400 });
    if (!body.start) return Response.json({ error: 'חובה להזין תאריך/שעת התחלה' }, { status: 400 });

    let emailMinutes;
    try {emailMinutes=validateGoogleEmailMinutes(body.google_email_minutes);}
    catch(e){return Response.json({error:e.message},{status:400});}
    if(emailMinutes!==null && (allDay || new Date(body.start).getTime()-emailMinutes*60000<=Date.now()))
      return Response.json({error:'יש לבחור תזכורת מייל שמועדה בעתיד עבור אירוע עם שעה מוגדרת'},{status:400});
    const { accessToken } = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID);

    const emailReminder=await googleEmailReminder(accessToken,emailMinutes);
    const eventBody = {
      ...(emailReminder?{reminders:emailReminder}:{}),
      summary: title,
      ...(body.location ? { location: body.location } : {}),
      ...(body.description ? { description: body.description } : {}),
      start: allDay ? { date: body.start } : { dateTime: body.start },
      end: allDay
        ? { date: body.end || body.start }
        : { dateTime: body.end || body.start },
    };

    const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(eventBody),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      const text = await res.text();
      return Response.json({ error: `Google Calendar API ${res.status}: ${text}` }, { status: res.status });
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