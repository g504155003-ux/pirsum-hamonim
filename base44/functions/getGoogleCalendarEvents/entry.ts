import { googleEmailReminder, mergeGoogleEmailReminder } from '../../shared/googleEmailReminder.ts';
import { rows } from '../../shared/tzintukRecipients.ts';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';

const CONNECTOR_ID = '6ad167cfe53c852bbc3415c6';
const MAX_CALENDARS = 30;

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { accessToken } = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID);

    // Stable Calendar event IDs make concurrent opens and retries safe.
    const svc=base44.asServiceRole;
    const waiting=rows(await svc.entities.TzintukReminder.filter({user_id:user.id,phone_google_pending:true},{limit:10}));
    const phoneEmailLate=waiting.some(r=>r.google_email_minutes!=null && new Date(r.event_start).getTime()-r.google_email_minutes*60000<=Date.now());
    const batches=new Map();
    for(const row of waiting) batches.set(row.event_id,[...(batches.get(row.event_id)||[]),row]);
    await Promise.allSettled([...batches.values()].map(async group=>{
      const r=group[0];
      if(!/^c[0-9a-f]{64}$/.test(r.event_id)) return false;
      const emailReminder=await googleEmailReminder(accessToken,r.google_email_minutes);
      const endpoint='https://www.googleapis.com/calendar/v3/calendars/primary/events';
      const headers={Authorization:`Bearer ${accessToken}`,'Content-Type':'application/json'};
      const response=await fetch(endpoint,{method:'POST',headers,signal:AbortSignal.timeout(6500),body:JSON.stringify({
        id:r.event_id,summary:r.event_title,...(emailReminder?{reminders:emailReminder}:{}),...(r.event_location?{location:r.event_location}:{}),start:{dateTime:r.event_start},end:{dateTime:r.event_end},
        extendedProperties:{private:{pirsumPhoneEvent:r.event_id}}
      })});
      if(response.status===409) {
        const existing=await fetch(endpoint+'/'+r.event_id,{headers,signal:AbortSignal.timeout(4000)});
        if(!existing.ok) return false;
        const present=await existing.json();
        if(present.extendedProperties?.private?.pirsumPhoneEvent!==r.event_id) return false;
        if(emailReminder && !present.reminders?.overrides?.some(x=>x.method==='email' && x.minutes===r.google_email_minutes)){
          const patch=await fetch(endpoint+'/'+r.event_id,{method:'PATCH',headers,signal:AbortSignal.timeout(6500),
            body:JSON.stringify({reminders:present.reminders?.useDefault===false?mergeGoogleEmailReminder(present.reminders.overrides||[],r.google_email_minutes):emailReminder})});
          if(!patch.ok)return false;
        }
      } else if(!response.ok) return false;
      await Promise.all(group.map(row=>svc.entities.TzintukReminder.update(row.id,{phone_google_pending:false})));
      return true;
    }));
    const phoneSyncPending=await svc.entities.TzintukReminder.count({user_id:user.id,phone_google_pending:true});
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
      phone_sync_pending:phoneSyncPending,
      phone_email_reminder_late:phoneEmailLate,
      events,
      calendar: calendarName,
      calendars_count: calendars.length || queriedCount,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}