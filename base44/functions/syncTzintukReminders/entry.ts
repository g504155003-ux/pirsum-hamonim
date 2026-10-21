import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';
import { CONNECTOR_ID } from '../../shared/tzintuk.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const service = base44.asServiceRole;

    const rem = await service.entities.TzintukReminder.filter({ user_id: user.id, status: 'pending' }, { limit: 50, sort: 'send_at' });
    const reminders = rem.items || [];
    if (reminders.length === 0) {
      return Response.json({ success: true, complete: true, checked: 0, results: [] });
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

    const results = [];
    let allVerified = true;
    const targets = reminders.slice(0, 30);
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
            // ביטול מאומת: האירוע עצמו מדווח מבוטל מול Google
            await service.entities.TzintukReminder.update(r.id, { status: 'cancelled', last_sync_state: 'ok', verified_at: nowISO });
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
          if (g.location && g.location !== r.event_location) {
            patch.event_location = g.location;
            changed = true;
          }
          if (g.etag) patch.version = g.etag;
          await service.entities.TzintukReminder.update(r.id, patch);
          return { r, kind: changed ? 'updated' : 'ok' };
        }
        if (res.status === 404 || res.status === 410) {
          const presentInList = !!idMap[targetId] || !!idMap[r.event_id];
          if (listComplete && !presentInList) {
            await service.entities.TzintukReminder.update(r.id, { status: 'cancelled', last_sync_state: 'ok', verified_at: nowISO });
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