import { handlePhoneCalendar } from '../../shared/phoneCalendar.ts';
import { checkTzintukEntry } from '../../shared/tzintukEntryCheck.ts';
import { enrollCaller } from '../../shared/tzintukEnrollment.ts';
import { rows, personalList, verifyPersonalList } from '../../shared/tzintukRecipients.ts';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { createRunTzintukTask, removeYemotTask, yemotApiCall } from '../../shared/tzintukTasks.ts';
import {
  normalizePhoneIL, sanitizeYemotText, jerusalemHHMM, SETTING_KEYS, isInQuietHours, isWithinWindow,
  MAX_PENDING_REMINDERS, MAX_EVENT_DEFERRALS, DEFERRAL_MIN_MINUTES,
  IVR_MAX_ALERTS,
} from '../../shared/tzintuk.ts';

// ===== מודול API נכנס לקו ימות המשיח — הקראת התראות יומן והשהת צינתוק =====
// פרוטוקול רשמי (https://f2.freeivr.co.il/topic/56): תשובת text/plain, פעולות מופרדות ב-'&'.
// מעבר שלוחה: go_to_folder=/N (לא goto=). אחרי go_to_folder אין לשרשר פעולות נוספות.
// פורמט read מתועד: read=t-הודעה=שם_משתנה,val,מקסימום,מינימום,זמן_המתנה,סוג_הקראה,חסימת_כוכבית,חסימת_אפס,מקשים_מותרים
//   (מקסימום לפני מינימום לפי התיעוד). אחרי read אין שרשור פעולות — הודעות מתקפלות לתוך טקסט ה-read.
// שם משתנה ייחודי לכל סבב קליטה (ימות שולחת בכל בקשה גם את הערכים מהסבבים הקודמים):
//   IvrC{סבב} (תפריט ראשי), IvrM{סבב}e{התראה} (תפריט התראה), IvrMin{סבב}e{התראה} (דקות לצינתוק נוסף).
// זיהוי המחייג לפי ApiPhone (פרוטוקול ימות המשיח), ApiCallerId כגיבוי בלבד.
// כניסה ראשית: תפריט 1/2/3 — 1 ו-2 מנתבים (go_to_folder) לשלוחות ההרשמה הקיימות של הקו, ללא אימות וללא גישה לנתונים.
// כניסה ישירה לשלוחה 3: הקראת ההתראה הראשונה מיד, ללא בקשה נוספת להקיש 3.

const outputLines = (params,lines) => lines.filter(Boolean).map(line=>line.replace(/(=Ivr(?:Min|M)\d+e)(\d+)(,(?:val|no),)/, (all,p,i,end)=>params._ivrAlertIds?.[Number(i)] ? p+i+'r'+params._ivrAlertIds[Number(i)]+end : all));
const PLAIN = { 'Content-Type': 'text/plain; charset=utf-8' };
// fmt=json מיועד לבדיקות בלבד — ימות המשיח מקבל תמיד text/plain לפי הפרוטוקול
const res = (params, lines) => params.fmt === 'json'
  ? Response.json({ lines: outputLines(params,lines) })
  : new Response(outputLines(params,lines).join('&'), { headers: PLAIN });
const endRes = (params, text) => res(params, [`id_list_message=t-${sanitizeYemotText(text)}`]);
const goodbye = (params) => res(params, ['id_list_message=t-להתראות.']);

// מקשים מותרים לפי התיעוד (ערך 10); ערך 9 הוא מיפוי תווים, לא רשימת מקשים.
const MENU_KEYS = '1237';
const MINUTE_KEYS = '0123456789';
// פקודת read מתועדת: שם_משתנה,val,מקסימום,מינימום,זמן_המתנה(שניות),סוג_הקראה,חסימת_כוכבית,חסימת_אפס,מקשים_מותרים
const readCmd = (varName, text, max, min, keys) =>
  `read=t-${sanitizeYemotText(text)}=${varName},no,${max},${min},7,NO,yes,no,,${max === 1 ? keys : ''},,,,,no`;
const mainMenuRead = (round, prefix = '') =>
  readCmd(`IvrC${round}`, `${prefix}להשוואת מחירי מזון הקש 2, לשמיעת התראות יומן הקש 3, להרשמה וניהול צינתוקים הקש 7`, 1, 1, MENU_KEYS);
const menuRead = (i, round, prefix = '') =>
  readCmd(`IvrM${round}e${i}`, `${prefix}לשמיעה חוזרת הקש 1, להתראה הבאה הקש 2, לקבלת צינתוק נוסף הקש 3, לביטול תזכורת נוספת הקש 4`, 1, 1, '1234');
const minutesRead = (i, round, prefix = '') =>
  readCmd(`IvrMin${round}e${i}`, `${prefix}הזן בעוד כמה דקות תרצה לקבל צינתוק נוסף, לפחות שתי דקות, ובסיום הקש סולמית`, '', 1, MINUTE_KEYS);

async function readParams(req) {
  const params = {};
  new URL(req.url).searchParams.forEach((v, k) => { params[k] = v; });
  if (req.method === 'POST') {
    const ct = (req.headers.get('content-type') || '').toLowerCase();
    try {
      if (ct.includes('json')) {
        Object.assign(params, await req.json().catch(() => ({})));
      } else if (ct.includes('multipart/form-data')) {
        const f = await req.formData();
        f.forEach((v, k) => { if (typeof v === 'string') params[k] = v; });
      } else {
        // Yemot can send a raw form body with an absent or generic Content-Type.
        new URLSearchParams(await req.text()).forEach((v,k)=>{params[k]=v;});
      }
    } catch (e) { /* המשך עם פרמטרי ה-URL */ }
  }
  return params;
}

export default async function(req) {
  let params = {};
  try {
    params = await readParams(req);
    if(params.mode === 'entry_check') return checkTzintukEntry(req,params);
    console.info('[IVR request]', JSON.stringify({method:req.method,content_type:req.headers.get('content-type'),extension:String(params.ApiExtension||''),has_phone:!!(params.ApiPhone||params.ApiCallerId),has_token:!!params.token,hangup:params.hangup==='yes'}));

    // ניתוק שיחה — אין מענה מיוחד
    if (params.hangup === 'yes') return new Response('', { headers: PLAIN });

    // הגנה מפני לולאה במקרה של קלט ריק חוזר
    if (Number(params.ApiDialCount || 0) > 60) return goodbye(params);

    // סבב הקלט האחרון שימות שלח — רק הוא מעובד; כל קליטה חדשה מקבלת שם ייחודי בסבב הבא
    // (ימות שולחת בכל בקשה גם את הערכים מהסבבים הקודמים — כולל בשמיעה חוזרת והזנה חוזרת)
    const ivrVars = Object.keys(params).flatMap((k) => {
      const m = k.match(/^Ivr(Min|M|C)(\d+)(?:e(\d+))?(?:r([A-Za-z0-9_-]+))?$/);
      return m ? [{ key: k, type: m[1], round: Number(m[2]), idx: m[3] !== undefined ? Number(m[3]) : -1, reminderId:m[4] || null }] : [];
    }).sort((a, b) => b.round - a.round);
    const latestVar = ivrVars[0] || null;
    const nextRound = (ivrVars.length ? ivrVars[0].round : 0) + 1;

    // זיהוי השלוחה הנוכחית לפי ApiExtension (פרוטוקול ימות המשיח)
    const extRaw = String(params.ApiExtension || '').trim();
    const firstSeg = extRaw.split('/').filter(Boolean)[0] || '';
    const isExt3 = firstSeg === '3';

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
    if (['', '8', '9'].includes(firstSeg) && latestVar?.type === 'C' && params[latestVar.key] === '2') {
      return res(params, ['go_to_folder=/2']);
    }
    const nowISO = new Date().toISOString();

    // 2. אימות המחייג: לפי ApiPhone לפי הפרוטוקול (ApiCallerId כגיבוי).
    //    טלפון מאומת ורשימה מאומתת של משתמש מורשה בלבד.
    //    מספר טלפון בבקשה לא מאומתת אינו חושף אירעות.
    const caller = normalizePhoneIL(params.ApiPhone || params.ApiCallerId || '');
    if (firstSeg === '4') {
      // Extension 4 includes optional Google email reminders queued for authenticated calendar sync; authenticates by the verified primary phone; saves event, schedules selected recipients and sends one system-template email.
      // Diagnostic calls only read the initial prompt, never accept confirmation data.
      if(params.mode==='calendar4_probe') {
        if(!secret || String(params.token || '')!==secret) return endRes(params,'שירות זה אינו זמין כרגע.');
        return await handlePhoneCalendar(service,caller,params.probeGoogleEmail==='yes' ? {PcDay:String(params.PcDay||''),PcTime:'1200',PcTitleOpt:'2',PcPlaceOpt:'2',PcLead:'0040'} : params.probeRecipients==='yes' ? {PcDay:String(params.PcDay||''),PcTime:'1200',PcTitleOpt:'2',PcPlaceOpt:'2',PcLead:'0040',PcGoogleEmail:'2'} : params.probeVoice==='yes' ? {PcDay:String(params.PcDay||''),PcTime:'1200',...(params.probePlace==='yes'?{PcTitleOpt:'2'}:{})} : {},readCmd,res,endRes);
      }
      return await handlePhoneCalendar(service,caller,params,readCmd,res,endRes);
    }
    if (firstSeg === '7') {
      const enrollment = await enrollCaller(service,caller,params,readCmd,res);
      if(enrollment instanceof Response) return enrollment;
      if (!/^0(?:5\d{8}|[23489]\d{7})$/.test(caller)) return endRes(params, 'נא לחייג ממספר ישראלי מזוהה.');
      const invitations = rows(await service.entities.TzintukRecipient.filter({phone:caller,status:{$ne:'disabled'}},{limit:20}));
      let list = await personalList(caller);
      if (!invitations.length) {
        const owner = enrollment?.owner || rows(await service.entities.TzintukSettings.filter({phone:caller,phone_verified:true},{limit:1}))[0];
        const assignment = owner ? rows(await service.entities.TzintukListAssignment.filter({user_id:owner.user_id},{limit:1}))[0] : null;
        if (!assignment) return endRes(params, 'יש להוסיף תחילה את מספר הטלפון בהגדרות הצינתוקים באתר פרסום המונים.');
        // Existing verified owners on a shared list can enroll in a dedicated list for individual delivery.
        list = owner?.list_membership_verified && !await verifyPersonalList(assignment.yemot_list,caller)
          ? await personalList(caller) : assignment.yemot_list;
      }
      for (const invitation of invitations) await service.entities.TzintukRecipient.update(invitation.id,{phone_verified:true});
      const result = await yemotApiCall('UpdateExtension', {path:'ivr2:/7/'+caller,type:'tzintuk',title:'הרשמה אישית',list_tzintuk:list,tzintuk_end:'hangup',voice:'ymSimcha',white_list:'yes'});
      if (!result.ok) return endRes(params, 'לא הצלחנו לפתוח את ההרשמה. נסה שוב מאוחר יותר.');
      const allowed = await yemotApiCall('UploadTextFile',{what:'ivr2:/7/'+caller+'/WhiteList.ini',contents:caller+'\n'});
      if (!allowed.ok) return endRes(params,'לא הצלחנו לאבטח את ההרשמה. נסה שוב מאוחר יותר.');
      return res(params, ['go_to_folder=/7/'+caller]);
    }
    // Returning from the native registration module: activate only a sole, matching subscriber.
    const invited = rows(await service.entities.TzintukRecipient.filter({phone:caller,status:{$ne:'disabled'},phone_verified:true},{limit:20}));
    for (const invitation of invited.filter(x=>x.status==='invited')) {
      if (await verifyPersonalList(invitation.yemot_list,caller)) await service.entities.TzintukRecipient.update(invitation.id,{status:'active',membership_verified:true});
    }
    const memberships = rows(await service.entities.TzintukRecipient.filter({phone:caller,status:'active',phone_verified:true,membership_verified:true},{limit:20}));
    const ownerIds = memberships.map(x=>x.user_id);
    const stRes = await service.entities.TzintukSettings.filter({phone:{$in:[caller,'972'+caller.slice(1)]}}, { limit: 20 });
    const primarySettings = (stRes.items || []).find((s) =>
      normalizePhoneIL(s.phone) === caller &&
      caller.length >= 9 &&
      s.phone_verified === true &&
      s.list_membership_verified === true &&
      s.service_enabled !== false
    );
    const memberSettings = ownerIds.length ? rows(await service.entities.TzintukSettings.filter({user_id:{$in:ownerIds},service_enabled:{$ne:false}},{limit:20})) : [];
    const settings = primarySettings || memberSettings[0];
    if (!settings && !isExt3) {
      const key = latestVar?.type === 'C' ? String(params[latestVar.key] || '') : '';
      if (key === '7') return res(params,['go_to_folder=/7']);
      if (key === '3') return res(params,['go_to_folder=/3']);
      return res(params, [mainMenuRead(nextRound)]);
    }
    if (!settings) {
      return endRes(params, 'אין לך הרשאה לשירות זה. להתראות.');
    }

    // התראות ממתינות: תזכורות פעילות לאירועים שעדיין לא התחילו
    const alRes = await service.entities.TzintukReminder.filter(
      { user_id: {$in:[...new Set([...(primarySettings ? [primarySettings.user_id] : []),...memberSettings.map(x=>x.user_id)])]}, event_start: { $gt: nowISO }, $and:[{$or:[{send_at:{$lte:nowISO}},{status:'sent'}]},{$or:[{recipient_phone:caller},...(primarySettings ? [{user_id:primarySettings.user_id,recipient_phone:{$exists:false}},{user_id:primarySettings.user_id,recipient_phone:null}] : [])]}], status: { $in: ['pending', 'claimed', 'sent'] } },
      { sort: 'event_start', limit: 30 }
    );
    // תזכורת השהה שנוצרה בקו לאירוע שכבר מוצג — אינה התראה נפרדת
    const seenEvents = new Set();
    const alerts = [];
    for (const r of (alRes.items || [])) {
      const own = r.owner_selected !== false && primarySettings && r.user_id === primarySettings.user_id && !r.recipient_phone;
      const member = memberships.some(x=>x.user_id===r.user_id && x.calendar_id===r.calendar_id);
      if (!(own || (normalizePhoneIL(r.recipient_phone)===caller && (member || primarySettings?.user_id===r.user_id)))) continue;
      const key = `${r.user_id}|${r.calendar_id}|${r.event_id}|${r.occurrence_id || ''}`;
      if (seenEvents.has(key)) continue;
      seenEvents.add(key);
      alerts.push(r);
      if (alerts.length >= IVR_MAX_ALERTS) break;
    }

    params._ivrAlertIds = alerts.map(x=>x.id);
    if (latestVar?.reminderId) latestVar.idx=alerts.findIndex(x=>x.id===latestVar.reminderId);

    // Main entry announces personal alerts before the general menu, only after authentication.
    if (!isExt3) {
      if (latestVar?.type === 'C') {
        const key = String(params[latestVar.key] || '');
        if (key === '3') return res(params, ['go_to_folder=/3']);
        if (key === '7') return res(params, ['go_to_folder=/7']);
      }
      const notice = alerts.length ? 'ממתינה לך הודעה על אירוע ביומן Google. לשמיעת ההודעה הקש 3. ' : '';
      return res(params, [mainMenuRead(nextRound, notice)]);
    }

    // 3. הקראת התראה: כותרת, יום, תאריך, שעה ומיקום מהנתונים שנשמרו באתר
    //    (טקסט גולמי — מנוקה בתוך readCmd; אין לשרשר הודעה כפעולה נפרדת לפני read)
    const alertText = (r, i, n) => {
      const d = new Date(r.event_start);
      const dayName = new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', weekday: 'long' }).format(d);
      const df = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric' });
      const [day, month] = df.format(d).split('/').map((x) => String(Number(x)));
      const time = jerusalemHHMM(r.event_start);
      const details = r.event_description ? `. פרטי האירוע: ${String(r.event_description).replace(/<[^>]*>/g, ' ').slice(0, 600)}` : '';
      const loc = r.event_location ? `. מקום הפגישה: ${String(r.event_location).slice(0,160)}` : '';
      return `התראה ${i + 1} מתוך ${n}. ${String(r.event_title || 'פגישה').slice(0,160)}. ${dayName}, בתאריך ${day} בחודש ${month}, בשעה ${time}${loc}${details}.`;
    };

    // קלט של מספר דקות לצינתוק נוסף — הפעולה האחרונה שבוצעה (הסבב הגבוה), נבדקת ראשונה
    if (latestVar && latestVar.type === 'Min') {
      const i = latestVar.idx;
      const r = alerts[i];
      if (!r) return endRes(params, 'ההתראה אינה זמינה עוד. להתראות.');
      const minsRaw = String(params[latestVar.key] || '').trim();
      if (!/^\d+$/.test(minsRaw)) {
        return res(params, [minutesRead(i, nextRound)]);
      }
      const mins = Number(minsRaw);
      if (!Number.isSafeInteger(mins) || mins < DEFERRAL_MIN_MINUTES) {
        return res(params, [minutesRead(i, nextRound, 'המספר אינו בטווח המותר.')]);
      }
      const startMs = new Date(r.event_start).getTime();
      const sendAtMs = Date.now() + mins * 60000;
      if (!isFinite(startMs) || !Number.isSafeInteger(sendAtMs) || sendAtMs >= startMs) {
        return res(params, [menuRead(i, nextRound, 'הפגישה מתחילה מוקדם מדי עבור צינתוק נוסף.')]);
      }

      // בדיקת מתג עצירה בזמן אמת
      const gStop = await service.entities.SystemSetting.filter({ key: SETTING_KEYS.GLOBAL_STOP }, { limit: 1 });
      if ((gStop.items || [])[0] && gStop.items[0].is_enabled) {
        return res(params, [menuRead(i, nextRound, 'השירות מושבת כרגע על ידי המנהל.')]);
      }

      const billing = rows(await service.entities.SystemSetting.filter({key:SETTING_KEYS.BILLING_STOP},{limit:1}))[0];
      const eventSettings = rows(await service.entities.TzintukSettings.filter({user_id:r.user_id},{limit:1}))[0];
      const when = new Date(sendAtMs).toISOString();
      const blocked = rows(await service.entities.TzintukBlockedWindow.filter({starts_at:{$lte:when}},{limit:100}));
      if (billing?.is_enabled || !eventSettings || eventSettings.service_enabled===false ||
          isInQuietHours(when,eventSettings.quiet_start,eventSettings.quiet_end) ||
          blocked.some(w=>isWithinWindow(when,w.starts_at,w.ends_at)))
        return res(params,[menuRead(i,nextRound,'לא ניתן לקבוע צינתוק במועד זה בגלל הגדרות השירות או שעות חסימה.')]);
      // מניעת כפילויות: תזכורת מתוכננת קרובה לאותו מועד כבר קיימת
      const exRes = await service.entities.TzintukReminder.filter({ user_id: r.user_id, event_id: r.event_id }, { limit: 50 });
      const sameOcc = (exRes.items || []).filter((x) => (x.occurrence_id || null) === (r.occurrence_id || null) && (x.calendar_id || 'primary') === (r.calendar_id || 'primary') && (!x.recipient_phone || normalizePhoneIL(x.recipient_phone) === caller));
      if (sameOcc.some(x=>x.is_ivr_deferral && x.yemot_sync_status==='unknown' && x.status!=='cancelled'))
        return res(params,[menuRead(i,nextRound,'תזמון קודם טרם הוכרע. אין לבקש שוב כדי למנוע כפילות.')]);
      const nearDup = sameOcc.some((x) => ['pending', 'claimed', 'unknown'].includes(x.status) &&
        Math.abs(new Date(x.send_at).getTime() - sendAtMs) <= 120000);
      if (nearDup) {
        return res(params, [menuRead(i, nextRound, 'כבר קיימת תזכורת מתוכננת קרובה למועד זה.')]);
      }

      // הגבלת מספר הדחיות לאירוע (התזכורת המקורית אינה נחשבת)
      const activeDeferrals = sameOcc.filter((x) => x.is_ivr_deferral && ['pending', 'claimed', 'sent', 'unknown'].includes(x.status)).length;
      if (activeDeferrals >= MAX_EVENT_DEFERRALS) {
        return res(params, [menuRead(i, nextRound, 'הגעת למספר ההשהות המרבי לאירוע זה.')]);
      }

      const pendCnt = await service.entities.TzintukReminder.count({ user_id: r.user_id, status: 'pending' });
      if (pendCnt >= MAX_PENDING_REMINDERS) {
        return res(params, [menuRead(i, nextRound, 'הגעת למספר המרבי של תזכורות פעילות.')]);
      }

      const asRes = await service.entities.TzintukListAssignment.filter({ user_id: r.user_id }, { limit: 1 });
      const recipient = memberships.find(x=>x.user_id===r.user_id && x.calendar_id===r.calendar_id);
      const list = (normalizePhoneIL(r.recipient_phone)===caller ? r.recipient_list : null) ||
        recipient?.yemot_list || (asRes.items || [])[0]?.yemot_list;
      if (!list) return res(params, [menuRead(i, nextRound, 'לא נמצאה רשימת צינתוקים מאומתת.')]);
      // A list must contain exactly this caller; never snooze an entire household list.
      const members = await yemotApiCall('TzintukimListManagement', {action:'getlistEnteres', TzintukimList:String(list)});
      const active = (members.data?.enteres || []).filter(x => [true, 1, '1', 'true'].includes(x.active));
      if (!members.ok || active.length !== 1 || normalizePhoneIL(active[0].phone) !== caller)
        return res(params, [menuRead(i, nextRound, 'לא ניתן לאמת רשימה אישית לנמען. לא נקבע צינתוק נוסף.')]);
      const sim = await service.entities.SystemSetting.filter({key:SETTING_KEYS.SIMULATION}, {limit:1});
      const simulation = (sim.items || [])[0]?.is_enabled !== false;
      const lockToken = crypto.randomUUID();
      const lockBefore = new Date(Date.now()-120000).toISOString();
      await service.entities.TzintukReminder.updateMany({id:r.id,$or:[{ivr_lock_at:{$exists:false}},{ivr_lock_at:null},{ivr_lock_at:{$lt:lockBefore}}]}, {$set:{ivr_lock_token:lockToken,ivr_lock_at:nowISO}});
      const locked = await service.entities.TzintukReminder.get(r.id);
      if (locked?.ivr_lock_token !== lockToken) return res(params,[menuRead(i,nextRound,'בקשה קודמת עדיין בטיפול. נא להמתין.')]);
      try {
      const recheck = rows(await service.entities.TzintukReminder.filter({user_id:r.user_id,event_id:r.event_id,is_ivr_deferral:true,recipient_phone:caller,status:{$in:['pending','claimed','unknown']}},{limit:50}));
      if (recheck.some(x=>x.calendar_id===r.calendar_id && (x.occurrence_id || null)===(r.occurrence_id || null) && Math.abs(new Date(x.send_at).getTime()-sendAtMs)<=120000))
        return res(params,[menuRead(i,nextRound,'כבר קיימת תזכורת מתוכננת קרובה למועד זה.')]);
      // שמירת תזכורת נוספת לנמען בלבד — ללא שינוי האירוע ב-Google
      const created = await service.entities.TzintukReminder.create({
        user_id: r.user_id,
        user_email: settings.user_email || r.user_email || null,
        calendar_id: r.calendar_id || 'primary',
        event_id: r.event_id,
        occurrence_id: r.occurrence_id || null,
        event_title: r.event_title || null,
        event_description: r.event_description || null,
        recipient_phone: caller,
        recipient_id: recipient?.id || null,
        is_ivr_deferral: true,
        recipient_list: String(list),
        scheduling_path: 'yemot',
        yemot_sync_status: 'unknown',
        event_start: r.event_start,
        event_end: r.event_end || null,
        event_location: r.event_location || null,
        all_day: r.all_day === true,
        minutes_before: Math.max(1, Math.round((startMs - sendAtMs) / 60000)),
        send_at: new Date(sendAtMs).toISOString(),
        status: 'pending',
        version: r.version || null,
      });
      if (simulation) {
        await service.entities.TzintukReminder.update(created.id, {status:'simulated', yemot_sync_status:null});
        return res(params, [menuRead(i, nextRound, 'מצב הדמיה פעיל. הבקשה נבדקה, אך לא יישלח צינתוק אמיתי.')]);
      }
      const scheduled = await createRunTzintukTask({description:`Tzrem:${created.id}`, sendAtISO:created.send_at, list});
      await service.entities.TzintukReminder.update(created.id, {
        yemot_task_id:scheduled.taskId || null, yemot_sync_status:scheduled.ok ? 'ok' : (scheduled.inconclusive ? 'unknown' : 'error'),
        yemot_sync_error:scheduled.error || null, yemot_scheduled_at:scheduled.ok ? created.send_at : null,
        status:scheduled.ok || scheduled.inconclusive ? 'pending' : 'failed',
      });
      if (!scheduled.ok) return res(params, [menuRead(i, nextRound, scheduled.inconclusive
        ? 'התזמון טרם אומת. אין לבקש שוב כדי למנוע כפילות.' : 'לא הצלחנו לתזמן צינתוק נוסף. ניתן לנסות שוב מאוחר יותר.')]);
      await service.entities.TzintukLog.create({
        reminder_id: created.id, user_id: r.user_id, attempt_at: nowISO,
        outcome: 'scheduled_by_ivr', simulated: false, is_test_data: false,
      });
      return res(params, [menuRead(i, nextRound, `נרשמת. תקבל צינתוק בעוד כ ${mins} דקות.`)]);
      } finally {
        await service.entities.TzintukReminder.updateMany({id:r.id,ivr_lock_token:lockToken},{$set:{ivr_lock_token:null,ivr_lock_at:null}});
      }
    }

    // קלט תפריט ההתראה: חזרה / הבאה / צינתוק נוסף (הסבב הגבוה בלבד)
    if (latestVar && latestVar.type === 'M') {
      const i = latestVar.idx;
      const r = alerts[i];
      if (!r) return endRes(params, 'ההתראה אינה זמינה עוד. להתראות.');
      const v = String(params[latestVar.key] || '').trim();
      if (v === '1') {
        return res(params, [menuRead(i, nextRound, `${alertText(r, i, alerts.length)} `)]);
      }
      if (v === '2') {
        if (i + 1 < alerts.length) {
          return res(params, [menuRead(i + 1, nextRound, `${alertText(alerts[i + 1], i + 1, alerts.length)} `)]);
        }
        return res(params, [menuRead(i, nextRound, 'אין התראות נוספות.')]);
      }
      if (v === '4') {
        const page = await service.entities.TzintukReminder.filter({user_id:r.user_id, event_id:r.event_id, is_ivr_deferral:true, recipient_phone:caller}, {limit:50});
        const rows = (page.items || []).filter(x => x.calendar_id === r.calendar_id && (x.occurrence_id || null) === (r.occurrence_id || null) && ['pending','claimed','unknown','cancelled'].includes(x.status) && x.yemot_sync_status !== 'disabled');
        let uncertain = false;
        for (const x of rows) {
          const result = x.yemot_task_id ? await removeYemotTask(x.yemot_task_id) : {ok:x.yemot_sync_status !== 'unknown'};
          uncertain ||= !result.ok;
          await service.entities.TzintukReminder.update(x.id, {status:'cancelled', yemot_sync_status:result.ok ? 'disabled' : 'unknown', yemot_sync_error:result.ok ? null : 'ביטול אצל הספק טרם אומת'});
        }
        return res(params, [menuRead(i, nextRound, uncertain ? 'בקשת הביטול נשמרה, אך הביטול אצל הספק טרם אומת.' : rows.length ? 'התזכורת הנוספת בוטלה.' : 'אין תזכורת נוספת לביטול.')]);
      }
      if (v === '3') {
        return res(params, [minutesRead(i, nextRound)]);
      }
      return res(params, [menuRead(i, nextRound)]);
    }

    // כניסה ישירה לשלוחה 3 — הקראת ההתראה הראשונה מיד, ללא בקשה נוספת להקיש 3
    if (!alerts.length) {
      return endRes(params, 'אין התראות ממתינות כרגע. להתראות.');
    }
    return res(params, [menuRead(0, nextRound, `${alertText(alerts[0], 0, alerts.length)} `)]);
  } catch (error) {
    console.error('[IVR failure]', String(error?.name || 'Error'), Number(error?.status || error?.statusCode || 0));
    // כשל כללי — מענה בפרוטוקול ללא חשיפת פרטים
    return res(params, ['id_list_message=t-אירעה שגיאה. נסה שוב מאוחר יותר. להתראות.']);
  }
}