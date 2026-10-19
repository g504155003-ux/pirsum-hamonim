import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';

const CONNECTOR_ID = '6ad167cfe53c852bbc3415c6';
const MAX_CALENDARS = 30;

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let accessToken = null;
    try {
      ({ accessToken } = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID));
    } catch {
      // אין חיבור פעיל ליומן Google עבור המשתמש — אין זו שגיאה
      return Response.json({ connected: false });
    }
    if (!accessToken) return Response.json({ connected: false });

    const body = await req.json().catch(() => ({}));
    const timeMin = body.timeMin || new Date().toISOString();
    const timeMax = body.timeMax || null;

    const eventsParams = `?maxResults=250&singleEvents=true&orderBy=startTime&timeMin=${encodeURIComponent(timeMin)}`
      + (timeMax ? `&timeMax=${encodeURIComponent(timeMax)}` : '');

    // 1. שלוף את רשימת כל היומנים של המשתמש
    const listRes = await fetch(
      `https://www.googleapis.com/calendar/v3/users/me/calendarList?maxResults=250&minAccessRole=free_busy`,
      { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000) }
    );

    let calendars = [];
    let calendarName = null;
    if (listRes.ok) {
      const listData = await listRes.json();
      calendars = (listData.items || []);
      const primary = calendars.find((c) => c.primary);
      if (primary) calendarName = primary.summary || primary.id;
    }

    let allEvents = [];
    const queriedCount = Math.min(calendars.length, MAX_CALENDARS);

    if (calendars.length === 0) {
      // נסיגה ליומן הראשי בלבד אם רשימת היומנים לא התקבלה
      const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events${eventsParams}`,
        { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000) }
      );
      if (!res.ok) {
        const text = await res.text();
        return Response.json({ error: `Google Calendar API ${res.status}: ${text}` }, { status: res.status });
      }
      const data = await res.json();
      allEvents = data.items || [];
      calendarName = calendarName || data.summary || null;
    } else {
      // 2. שלוף אירועים מכל יומן במקביל (עד MAX_CALENDARS)
      const slices = await Promise.all(calendars.slice(0, MAX_CALENDARS).map((cal) =>
        fetch(
          `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cal.id)}/events${eventsParams}`,
          { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000) }
        ).then((r) => r.ok ? r.json() : { items: [] }).catch(() => ({ items: [] }))
      ));
      slices.forEach((s) => { if (s && s.items) allEvents = allEvents.concat(s.items); });
    }

    const events = allEvents
      .map((e) => ({
        id: e.id,
        title: e.summary || '(ללא כותרת)',
        start: (e.start && (e.start.dateTime || e.start.date)) || null,
        end: (e.end && (e.end.dateTime || e.end.date)) || null,
        location: e.location || null,
        htmlLink: e.htmlLink || null,
        allDay: !!(e.start && e.start.date && !e.start.dateTime),
        colorId: e.colorId || null,
      }))
      .filter((e) => e.start)
      .sort((a, b) => new Date(a.start) - new Date(b.start));

    return Response.json({
      connected: true,
      events,
      calendar: calendarName,
      calendars_count: calendars.length || queriedCount,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}