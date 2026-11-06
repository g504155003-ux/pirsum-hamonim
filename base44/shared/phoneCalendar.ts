import { secrets } from 'base44:runtime';
import { rows, verifyPersonalList } from './tzintukRecipients.ts';
import { normalizePhoneIL, SETTING_KEYS, isInQuietHours, isWithinWindow, MAX_PENDING_REMINDERS } from './tzintuk.ts';
import { createRunTzintukTask } from './tzintukTasks.ts';

export function parsePhoneLead(raw: string) {
  if (!/^\d{4}$/.test(raw) || Number(raw.slice(2)) >= 60) return null;
  return Number(raw.slice(0,2))*60 + Number(raw.slice(2));
}
const zone = 'Asia/Jerusalem';
const fmt = new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function parsePhoneEventTime(day: string, time: string) {
  if (!/^\d{8}$/.test(day) || !/^\d{4}$/.test(time)) return null;
  const d=day.slice(0,2),m=day.slice(2,4),y=day.slice(4),h=time.slice(0,2),n=time.slice(2);
  if (+y<2026 || +h>23 || +n>59) return null;
  const wall=Date.UTC(+y,+m-1,+d,+h,+n);
  const candidates=[2,3].map(offset=>new Date(wall-offset*3600000)).filter(at=>{
    const p=Object.fromEntries(fmt.formatToParts(at).map(x=>[x.type,x.value]));
    return p.day===d && p.month===m && p.year===y && p.hour===h && p.minute===n;
  });
  return candidates.length===1 ? candidates[0] : null;
}
export async function phoneCalendarCode(userId: string, phone: string) {
  const secret=secrets.get('TZINTUK_IVR_SECRET');
  if (!secret) throw new Error('Phone calendar unavailable');
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const sig=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode('calendar4:'+userId+':'+phone));
  return (new DataView(sig).getBigUint64(0)%1000000000000n).toString().padStart(12,'0');
}
const hex = async (s:string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const eventTitle='אירוע מהטלפון';
export async function handlePhoneCalendar(service, caller, p, read, reply, end) {
  const say=(msg)=>end(p,msg);
  const input=(key,msg,max='',min=1,keys='')=>reply(p,[read(key,msg,max,min,keys)]);
  const match=rows(await service.entities.TzintukSettings.filter({phone:{$in:[caller,'972'+caller.slice(1)]},phone_verified:true,list_membership_verified:true,service_enabled:true},{limit:2}));
  if (!/^0(?:5\d{8}|[23489]\d{7})$/.test(caller) || match.length!==1 || normalizePhoneIL(match[0].phone)!==caller)
    return say('יצירת אירוע זמינה לבעל חשבון עם מספר ראשי מאומת ושירות פעיל.');
  const st=match[0];
  if (!p.PcCode) return input('PcCode','הזן את קוד יצירת האירועים מאתר פרסום המונים ובסיום הקש סולמית','',12);
  if (String(p.PcCode)!==await phoneCalendarCode(st.user_id,caller)) return say('קוד יצירת האירועים אינו תקין.');
  if (!p.PcDay) return input('PcDay','הקש תאריך בשמונה ספרות. שתי ספרות ליום, שתי ספרות לחודש וארבע ספרות לשנה. בסיום הקש סולמית','',8);
  if (!p.PcTime) return input('PcTime','הקש את שעת האירוע בארבע ספרות. שתי ספרות לשעות ושתי ספרות לדקות. בסיום הקש סולמית','',4);
  const start=parsePhoneEventTime(String(p.PcDay),String(p.PcTime));
  if (!start || start.getTime()<=Date.now()) return say('התאריך או השעה אינם תקינים או שכבר עברו. חייג שוב להזנה מחדש.');
  if (!p.PcLead) return input('PcLead','הקש ארבע ספרות לצינתוק לפני האירוע. שתי ספרות לשעות ושתי ספרות לדקות. לדוגמה אפס אפס ארבע אפס הן ארבעים דקות. בסיום הקש סולמית','',4);
  const lead=parsePhoneLead(String(p.PcLead));
  if (lead===null || lead<2) return say('יש להקיש ארבע ספרות, לפחות שתי דקות, כאשר שתי ספרות הדקות הן בין אפס לחמישים ותשע.');
  const send=new Date(start.getTime()-lead*60000);
  if (send.getTime()<Date.now()+60000) return say('מועד הצינתוק קרוב מדי או שכבר עבר. קבע מועד מאוחר יותר.');
  if (!p.PcConfirm) return input('PcConfirm','אירוע בתאריך '+fmt.format(start)+' עם צינתוק בתאריך '+fmt.format(send)+' . לאישור הקש אחת. לביטול הקש שתיים',1,1,'12');
  if (String(p.PcConfirm)!=='1') return say('הפעולה בוטלה.');
  const call=String(p.ApiCallId||'');
  if (!call || call.length>160) return say('לא ניתן לזהות את השיחה. נסה שוב.');
  const eventId='c'+await hex(st.user_id+':'+call);
  const lock=crypto.randomUUID(), now=new Date().toISOString();
  await service.entities.TzintukSettings.updateMany({id:st.id,$or:[{phone_event_lock_until:{$exists:false}},{phone_event_lock_until:null},{phone_event_lock_until:{$lt:now}}]},{$set:{phone_event_lock_token:lock,phone_event_lock_until:new Date(Date.now()+120000).toISOString()}});
  if ((await service.entities.TzintukSettings.get(st.id))?.phone_event_lock_token!==lock) return say('פעולה קודמת עדיין בטיפול. נסה שוב מאוחר יותר.');
  try {
    const current=await service.entities.TzintukSettings.get(st.id);
    if (!current?.service_enabled || !current.phone_verified || !current.list_membership_verified || normalizePhoneIL(current.phone)!==caller)
      return say('ההרשאה ליצירת אירוע אינה פעילה.');
    const existing=rows(await service.entities.TzintukReminder.filter({user_id:st.user_id,event_id:eventId},{limit:1}))[0];
    if (existing) return say(existing.yemot_sync_status==='ok'?'האירוע כבר נשמר והצינתוק נקבע.':'האירוע כבר נשמר. תזמון הצינתוק לא אומת.');
    if (await service.entities.TzintukReminder.count({user_id:st.user_id,status:'pending'})>=MAX_PENDING_REMINDERS)
      return say('הגעת למספר המרבי של תזכורות פעילות.');
    const toggles=rows(await service.entities.SystemSetting.filter({key:{$in:[SETTING_KEYS.SIMULATION,SETTING_KEYS.GLOBAL_STOP,SETTING_KEYS.BILLING_STOP]}},{limit:10}));
    const simulation=toggles.find(x=>x.key===SETTING_KEYS.SIMULATION)?.is_enabled!==false;
    if (toggles.some(x=>x.key!==SETTING_KEYS.SIMULATION && x.is_enabled)) return say('השירות מושבת כרגע.');
    const when=send.toISOString();
    const blocked=rows(await service.entities.TzintukBlockedWindow.filter({starts_at:{$lte:when},ends_at:{$gt:when}},{limit:5}));
    if (isInQuietHours(when,current.quiet_start,current.quiet_end) || blocked.some(w=>isWithinWindow(when,w.starts_at,w.ends_at)))
      return say('מועד הצינתוק נמצא בשעות חסומות.');
    const assignment=rows(await service.entities.TzintukListAssignment.filter({user_id:st.user_id},{limit:1}))[0];
    if (!assignment?.yemot_list || (!simulation && !await verifyPersonalList(assignment.yemot_list,caller))) return say('לא נמצאה רשימת צינתוקים אישית מאומתת.');
    const saved=await service.entities.TzintukReminder.create({user_id:st.user_id,user_email:st.user_email,calendar_id:'primary',event_id:eventId,
      event_title:eventTitle,event_start:start.toISOString(),event_end:new Date(start.getTime()+1800000).toISOString(),all_day:false,
      minutes_before:lead,send_at:when,phone_google_pending:true,recipient_list:String(assignment.yemot_list),
      status:simulation?'simulated':'pending',scheduling_path:'yemot',yemot_sync_status:simulation?null:'unknown'});
    if (simulation) return say('האירוע נשמר. מצב הדמיה פעיל ולכן לא נקבע צינתוק אמיתי.');
    const result=await createRunTzintukTask({description:'Tzrem:'+saved.id,sendAtISO:when,list:assignment.yemot_list});
    await service.entities.TzintukReminder.update(saved.id,{yemot_task_id:result.taskId||null,
      yemot_sync_status:result.ok?'ok':result.inconclusive?'unknown':'error',yemot_sync_error:result.error||null,
      yemot_scheduled_at:result.ok?when:null,status:result.ok||result.inconclusive?'pending':'failed'});
    return say((result.ok?'האירוע נשמר והצינתוק נקבע.':'האירוע נשמר אך קביעת הצינתוק לא אומתה.')+' האירוע יתווסף ליומן גוגל בפתיחת היומן באתר.');
  } finally {
    await service.entities.TzintukSettings.updateMany({id:st.id,phone_event_lock_token:lock},{$set:{phone_event_lock_token:null,phone_event_lock_until:null}});
  }
}
