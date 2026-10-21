import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import {
  normalizePhoneIL, sanitizeYemotText, jerusalemHHMM, SETTING_KEYS,
  MAX_PENDING_REMINDERS, MAX_EVENT_DEFERRALS, DEFERRAL_MIN_MINUTES, DEFERRAL_MAX_MINUTES,
  IVR_MAX_ALERTS,
} from '../../shared/tzintuk.ts';

// ===== מודול API נכנס לקו ימות המשיח — הקראת התראות יומן והשהת צינתוק =====
// פרוטוקול: תשובת text/plain, פעולות מופרדות ב-'&', קריאת קלט ב-read=...
// זיהוי המחייג לפי ApiPhone (פרוטוקול ימות המשיח), ApiCallerId כגיבוי בלבד.
// כניסה ראשית: תפריט 1/2/3 — 1 ו-2 מנתבים (goto) לשלוחות ההרשמה הקיימות של הקו, ללא אימות וללא גישה לנתונים.
// כניסה ישירה לשלוחה 3: הקראת ההתראה הראשונה מיד, ללא בקשה נוספת להקיש 3.

const PLAIN = { 'Content-Type': 'text/plain; charset=utf-8' };
// fmt=json מיועד לבדיקות בלבד — ימות המשיח מקבל תמיד text/plain לפי הפרוטוקול
const res = (params, lines) => params.fmt === 'json'
  ? Response.json({ lines: lines.filter(Boolean) })
  : new Response(lines.filter(Boolean).join('&'), { headers: PLAIN });
const endRes = (params, text) => res(params, [`id_list_message=t-${sanitizeYemotText(text)}`]);
const goodbye = (params) => res(params, ['id_list_message=t-להתראות.']);
const mainMenuRead = () => 'read=t-לשלוחה 1 הקש 1, לשלוחה 2 הקש 2, להתראות יומן ולצינתוקים הקש 3=IvrChoice,values,1,3,Digits,none';

async function readParams(req) {
  const params = {};
  new URL(req.url).searchParams.forEach((v, k) => { params[k] = v; });
  if (req.method === 'POST') {
    const ct = (req.headers.get('content-type') || '').toLowerCase();
    try {
      if (ct.includes('json')) {
        Object.assign(params, await req.json().catch(() => ({})));
      } else if (ct.includes('form')) {
        const f = await req.formData();
        f.forEach((v, k) => { if (typeof v === 'string') params[k] = v; });
      } else if (ct.includes('text/plain')) {
        const body = await req.text();
        for (const kv of body.split('&')) {
          const i = kv.indexOf('=');
          if (i > 0) params[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' '));
        }
      }
    } catch (e) { /* המשך עם פרמטרי ה-URL */ }
  }
  return params;
}

export default async function(req) {
  let params = {};
  try {
    params = await readParams(req);

    // ניתוק שיחה — אין מענה מיוחד
    if (params.HangupStatus) return new Response('', { headers: PLAIN });

    // הגנה מפני לולאה במקרה של קלט ריק חוזר
    if (Number(params.ApiDialCount || 0) > 10) return goodbye(params);

    // זיהוי השלוחה הנוכחית לפי ApiExtension (פרוטוקול ימות המשיח)
    const extRaw = String(params.ApiExtension || '').trim();
    const firstSeg = extRaw.split('/').filter(Boolean)[0] || '';
    const isExt3 = firstSeg === '3';

    // ===== כניסה ראשית: ניתוב בלבד — ללא אימות וללא גישה לנתונים =====
    // מאפשר לכל מחייג להגיע לשלוחות ההרשמה הקיימות 1 ו-2 של הקו.
    if (!isExt3) {
      if (params.IvrChoice !== undefined) {
        const v = String(params.IvrChoice).trim();
        if (v === '1') return res(params, ['goto=/1']);
        if (v === '2') return res(params, ['goto=/2']);
        if (v === '3') return res(params, ['goto=/3']);
      }
      return res(params, [mainMenuRead()]);
    }

    // ===== שלוחה 3: התראות יומן וצינתוקים =====
    const base44 = createClientFromRequest(req);
    const service = base44.asServiceRole;

    // 1. אימות מקור הפנייה: סוד חיבור ייעודי לימות המשיח, או מנהל מאומת לתחקור.
    //    בקשה ללא סוד תקין וללא הרשאת מנהל מקבלת מענה כללי ללא חשיפת מידע.
    const secret = secrets.get('TZINTUK_IVR_SECRET');
    let authorized = !!secret && String(params.token || '') === secret;
    if (!authorized) {
      try {
        const me = await base44.auth.me();
        authorized = !!(me && me.role === 'admin');
      } catch (e) { authorized = false; }
    }
    if (!authorized) {
      return endRes(params, 'שירות זה אינו זמין כרגע. להתראות.');
    }
    const nowISO = new Date().toISOString();

    // 2. אימות המחייג: לפי ApiPhone לפי הפרוטוקול (ApiCallerId כגיבוי).
    //    טלפון מאומת ורשימה מאומתת של משתמש מורשה בלבד.
    //    מספר טלפון בבקשה לא מאומתת אינו חושף אירועים.
    const caller = normalizePhoneIL(params.ApiPhone || params.ApiCallerId || '');
    const stRes = await service.entities.TzintukSettings.filter({}, { limit: 50 });
    const settings = (stRes.items || []).find((s) =>
      normalizePhoneIL(s.phone) === caller &&
      caller.length >= 9 &&
      s.phone_verified === true &&
      s.list_membership_verified === true &&
      s.service_enabled !== false
    );
    if (!settings) {
      return endRes(params, 'אין לך הרשאה לשירות זה. להתראות.');
    }

    // התראות ממתינות: תזכורות פעילות לאירועים שעדיין לא התחילו
    const alRes = await service.entities.TzintukReminder.filter(
      { user_id: settings.user_id, event_start: { $gt: nowISO }, status: { $in: ['pending', 'claimed', 'sent'] } },
      { sort: 'event_start', limit: 30 }
    );
    // תזכורת השהה שנוצרה בקו לאירוע שכבר מוצג — אינה התראה נפרדת
    const seenEvents = new Set();
    const alerts = [];
    for (const r of (alRes.items || [])) {
      const key = `${r.event_id}|${r.occurrence_id || ''}`;
      if (seenEvents.has(key)) continue;
      seenEvents.add(key);
      alerts.push(r);
      if (alerts.length >= IVR_MAX_ALERTS) break;
    }

    // 3. הקראת התראה: כותרת, יום, תאריך, שעה ומיקום מהנתונים שנשמרו באתר
    const alertText = (r, i, n) => {
      const d = new Date(r.event_start);
      const dayName = new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', weekday: 'long' }).format(d);
      const df = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric' });
      const [day, month] = df.format(d).split('/').map((x) => String(Number(x)));
      const time = jerusalemHHMM(r.event_start);
      const loc = r.event_location ? `. מקום הפגישה: ${r.event_location}` : '';
      const txt = sanitizeYemotText(`התראה ${i + 1} מתוך ${n}. ${r.event_title || 'פגישה'}. ${dayName}, בתאריך ${day} בחודש ${month}, בשעה ${time}${loc}.`);
      return `id_list_message=t-${txt}`;
    };
    const menuRead = (i) => `read=t-לשמיעה חוזרת הקש 1, להתראה הבאה הקש 2, לקבלת צינתוק נוסף הקש 3=IvrM${i},values,1,1,Digits,none`;
    const minutesRead = (i) => `read=t-הקש את מספר הדקות, בין 2 ל-180=IvrMin${i},values,1,3,Digits,none`;

    // קלט של מספר דקות לצינתוק נוסף — הפעולה האחרונה שבוצעה, נבדקת ראשונה
    const minVars = Object.keys(params).filter((k) => /^IvrMin\d+$/.test(k));
    for (const k of minVars.sort((a, b) => Number(b.slice(6)) - Number(a.slice(6)))) {
      const i = Number(k.slice(6));
      const r = alerts[i];
      if (!r) return endRes(params, 'ההתראה אינה זמינה עוד. להתראות.');
      const minsRaw = String(params[k] || '').trim();
      if (!/^\d{1,3}$/.test(minsRaw)) {
        return res(params, [`read=t-נא להקיש מספר דקות, בין 2 ל-180=IvrMin${i},values,1,3,Digits,none`]);
      }
      const mins = Number(minsRaw);
      if (mins < DEFERRAL_MIN_MINUTES || mins > DEFERRAL_MAX_MINUTES) {
        return res(params, [`id_list_message=t-המספר אינו בטווח המותר.`, minutesRead(i)]);
      }
      const startMs = new Date(r.event_start).getTime();
      const sendAtMs = Date.now() + mins * 60000;
      if (!isFinite(startMs) || sendAtMs >= startMs) {
        return res(params, [`id_list_message=t-הפגישה מתחילה מוקדם מדי עבור צינתוק נוסף.`, menuRead(i)]);
      }

      // בדיקת מתג עצירה בזמן אמת
      const gStop = await service.entities.SystemSetting.filter({ key: SETTING_KEYS.GLOBAL_STOP }, { limit: 1 });
      if ((gStop.items || [])[0] && gStop.items[0].is_enabled) {
        return res(params, [`id_list_message=t-השירות מושבת כרגע על ידי המנהל.`, menuRead(i)]);
      }

      // מניעת כפילויות: תזכורת מתוכננת קרובה לאותו מועד כבר קיימת
      const exRes = await service.entities.TzintukReminder.filter({ user_id: r.user_id, event_id: r.event_id }, { limit: 50 });
      const sameOcc = (exRes.items || []).filter((x) => (x.occurrence_id || null) === (r.occurrence_id || null));
      const nearDup = sameOcc.some((x) => ['pending', 'claimed'].includes(x.status) &&
        Math.abs(new Date(x.send_at).getTime() - sendAtMs) <= 120000);
      if (nearDup) {
        return res(params, [`id_list_message=t-כבר קיימת תזכורת מתוכננת קרובה למועד זה.`, menuRead(i)]);
      }

      // הגבלת מספר הדחיות לאירוע (התזכורת המקורית אינה נחשבת)
      const activeDeferrals = sameOcc.filter((x) => ['pending', 'claimed', 'sent'].includes(x.status)).length - 1;
      if (activeDeferrals >= MAX_EVENT_DEFERRALS) {
        return res(params, [`id_list_message=t-הגעת למספר ההשהות המרבי לאירוע זה.`, menuRead(i)]);
      }

      const pendCnt = await service.entities.TzintukReminder.count({ user_id: settings.user_id, status: 'pending' });
      if (pendCnt >= MAX_PENDING_REMINDERS) {
        return res(params, [`id_list_message=t-הגעת למספר המרבי של תזכורות פעילות.`, menuRead(i)]);
      }

      // שמירת תזכורת נוספת לנמען בלבד — ללא שינוי האירוע ב-Google
      const created = await service.entities.TzintukReminder.create({
        user_id: r.user_id,
        user_email: settings.user_email || r.user_email || null,
        calendar_id: r.calendar_id || 'primary',
        event_id: r.event_id,
        occurrence_id: r.occurrence_id || null,
        event_title: r.event_title || null,
        event_start: r.event_start,
        event_end: r.event_end || null,
        event_location: r.event_location || null,
        all_day: r.all_day === true,
        minutes_before: Math.max(1, Math.round((startMs - sendAtMs) / 60000)),
        send_at: new Date(sendAtMs).toISOString(),
        status: 'pending',
        version: r.version || null,
      });
      await service.entities.TzintukLog.create({
        reminder_id: created.id, user_id: settings.user_id, attempt_at: nowISO,
        outcome: 'scheduled_by_ivr', simulated: false, is_test_data: false,
      });
      const confirm = sanitizeYemotText(`נרשמת. תקבל צינתוק בעוד כ ${mins} דקות. השליחה מתבצעת במחזור התזמון הרגיל.`);
      return res(params, [`id_list_message=t-${confirm}`, menuRead(i)]);
    }

    // קלט תפריט ההתראה: חזרה / הבאה / צינתוק נוסף
    const menuVars = Object.keys(params).filter((k) => /^IvrM\d+$/.test(k));
    for (const k of menuVars.sort((a, b) => Number(b.slice(4)) - Number(a.slice(4)))) {
      const i = Number(k.slice(4));
      const r = alerts[i];
      if (!r) return endRes(params, 'ההתראה אינה זמינה עוד. להתראות.');
      const v = String(params[k] || '').trim();
      if (v === '1') {
        return res(params, [alertText(r, i, alerts.length), menuRead(i)]);
      }
      if (v === '2') {
        if (i + 1 < alerts.length) {
          return res(params, [alertText(alerts[i + 1], i + 1, alerts.length), menuRead(i + 1)]);
        }
        return res(params, [`id_list_message=t-אין התראות נוספות.`, menuRead(i)]);
      }
      if (v === '3') {
        return res(params, [minutesRead(i)]);
      }
      return res(params, [menuRead(i)]);
    }

    // כניסה ישירה לשלוחה 3 — הקראת ההתראה הראשונה מיד, ללא בקשה נוספת להקיש 3
    if (!alerts.length) {
      return endRes(params, 'אין התראות ממתינות כרגע. להתראות.');
    }
    return res(params, [alertText(alerts[0], 0, alerts.length), menuRead(0)]);
  } catch (error) {
    // כשל כללי — מענה בפרוטוקול ללא חשיפת פרטים
    return res(params, ['id_list_message=t-אירעה שגיאה. נסה שוב מאוחר יותר. להתראות.']);
  }
}