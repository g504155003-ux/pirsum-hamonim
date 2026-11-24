import { h1, h2, p, list, button, notice, infoBox } from './mchadashEmail.ts';
const escape = (v) => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date = v => new Intl.DateTimeFormat('he-IL',{timeZone:'Asia/Jerusalem',dateStyle:'full',timeStyle:'short'}).format(new Date(v));
export function phoneEventSummaryBody(event, deliveries) {
 const hasGoogleEmail=event.google_email_minutes!==undefined && event.google_email_minutes!==null;
 const googleEmailAt=hasGoogleEmail ? new Date(new Date(event.event_start).getTime()-event.google_email_minutes*60000).toISOString() : null;
 const googleEmailBlock=hasGoogleEmail ? notice(
 '<p style="margin:0 0 6px;"><strong>נבחרה קבלת תזכורת במייל מ־Google.</strong></p>'+
 '<p style="margin:0 0 6px;"><strong>מצב:</strong> ממתינה להפעלה ביומן Google — עדיין לא פעילה.</p>'+
 '<p style="margin:0 0 6px;"><strong>זמן ההתראה:</strong> '+escape(event.google_email_minutes)+' דקות לפני האירוע.</p>'+
 '<p style="margin:0 0 6px;"><strong>מועד התזכורת המתוכנן:</strong> '+escape(date(googleEmailAt))+'</p>'+
 '<p style="margin:0;">יש ללחוץ על הכפתור למטה ולפתוח את היומן באתר לפני מועד התזכורת. לאחר התחברות וחיבור תקין ל־Google, ההגדרה תישמר ביומן ו־Google תהיה אחראית לשליחת המייל. אין להסתמך על תזכורת שמועדה כבר עבר.</p>',
 'תזכורת מייל דרך גוגל','yellow') : '';
 const status=r=>r.ok?'תוזמן בימות המשיח':r.unknown?'התזמון טרם אומת':'לא תוזמן — יש לבדוק באתר';
 const rows=[['אירוע',event.event_title],['מועד האירוע',date(event.event_start)],...(event.event_location?[['מיקום',event.event_location]]:[]),
 ['מועד הצינתוק',date(event.send_at)],['הקדמה לאירוע',Math.floor(event.minutes_before/60)+' שעות ו־'+event.minutes_before%60+' דקות']]
 .map(([label,value])=>[escape(label),escape(value)]);
 return h1('האירוע שקבעת בטלפון נשמר')+
 p('כדי להוסיף אותו גם ליומן Google שלך, יש לפתוח את היומן באתר כאשר החיבור ל־Google פעיל.')+
 infoBox(rows)+googleEmailBlock+h2('נמענים ומצב התזמון')+
 list(deliveries.map(r=>'<span dir="ltr">'+escape(r.phone)+'</span> — '+status(r)))+
 p('כניסה לאתר אינה יוצרת צינתוק נוסף. הסנכרון מעדכן את האירוע ביומן Google.')+
 button('https://pirsum-hamonim.com/GoogleCalendarMonthly','כניסה לאתר לצורך עדכון');
}
export async function sendPhoneEventSummaryEmail(service,event,deliveries,assignment) {
 const failure=' לא הצלחנו לאשר את שליחת המייל. יש להיכנס לאתר לצורך עדכון היומן.';
 let attempted=false,accepted=false;
 try {
  // Service-only account lookup: never accept a recipient email supplied by the phone caller.
  const owner=await service.entities.User.get(event.user_id).catch(()=>null);
  const email=String(owner?.email || assignment?.user_email || '').trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    await service.entities.TzintukReminder.update(event.id,{phone_summary_email_status:'failed'});
    return failure;
  }
  await service.entities.TzintukReminder.update(event.id,{phone_summary_email_status:'sending'});
  attempted=true;
  const result=await service.functions.invoke('sendEmailViaResend',{
   to:email,subject:'האירוע שקבעת בטלפון — תזכורת לעדכון יומן Google',
   html:phoneEventSummaryBody(event,deliveries),from_name:'מ׳חדש',raw_html:false,
  });
  const data=result?.data ?? result;
  accepted=data?.success===true && !data.deferred && !!data.messageId &&
    !['bounced','failed','complained','unsubscribed'].includes(data.status);
  await service.entities.TzintukReminder.update(event.id,{
   phone_summary_email_status:accepted?'sent':data?.error?'failed':'unknown',
   ...(accepted?{phone_summary_email_sent_at:new Date().toISOString(),phone_summary_email_id:String(data.messageId)}:{})
  });
  return accepted?' נשלח אליך מייל עם פרטי האירוע ותזכורת להיכנס לאתר לצורך עדכון היומן.':failure;
 } catch {
  // An uncertain send is never retried automatically: the provider may already have accepted it.
  try {await service.entities.TzintukReminder.update(event.id,{phone_summary_email_status:accepted?'sent':attempted?'unknown':'failed'});} catch {}
  return accepted?' נשלח אליך מייל עם פרטי האירוע ותזכורת להיכנס לאתר לצורך עדכון היומן.':failure;
 }
}
