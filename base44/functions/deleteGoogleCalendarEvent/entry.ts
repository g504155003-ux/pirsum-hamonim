import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';

const CONNECTOR_ID = '6ad167cfe53c852bbc3415c6';

// מחיקת אירוע מהיומן של המשתמש המחובר (יומן ראשי).
// אירוע שכבר נמחק (404) נחשב כמחיקה מוצלחת — התוצאה שהמשתמש ביקש כבר מתקיימת.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const eventId = String(body.event_id || '').trim();
    if (!eventId) return Response.json({ error: 'חסר מזהה אירוע' }, { status: 400 });

    const calendarId = body.calendar_id || 'primary';
    const { accessToken } = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID);

    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(15000),
      }
    );

    if (res.status === 404 || res.status === 410) {
      return Response.json({ success: true, already_deleted: true });
    }
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return Response.json({ error: `מחיקת האירוע ב-Google נכשלה (${res.status}): ${String(text).slice(0, 200)}` }, { status: res.status });
    }

    return Response.json({ success: true, event_id: eventId });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}