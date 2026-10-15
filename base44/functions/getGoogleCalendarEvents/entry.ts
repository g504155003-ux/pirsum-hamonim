import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';

const CONNECTOR_ID = '6acebe32263656cf7ae6ab77';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { accessToken } = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID);

    const body = await req.json().catch(() => ({}));
    const timeMin = body.timeMin || new Date().toISOString();
    const timeMax = body.timeMax || null;

    let url = `https://www.googleapis.com/calendar/v3/calendars/primary/events`
      + `?maxResults=250&singleEvents=true&orderBy=startTime&timeMin=${encodeURIComponent(timeMin)}`;
    if (timeMax) url += `&timeMax=${encodeURIComponent(timeMax)}`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      const text = await res.text();
      return Response.json({ error: `Google Calendar API ${res.status}: ${text}` }, { status: res.status });
    }
    const data = await res.json();
    const events = (data.items || []).map((e) => ({
      id: e.id,
      title: e.summary || '(ללא כותרת)',
      start: (e.start && (e.start.dateTime || e.start.date)) || null,
      end: (e.end && (e.end.dateTime || e.end.date)) || null,
      location: e.location || null,
      htmlLink: e.htmlLink || null,
      allDay: !!(e.start && e.start.date && !e.start.dateTime),
    }));
    return Response.json({ connected: true, events, calendar: data.summary || null });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}