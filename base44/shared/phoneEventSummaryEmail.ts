const escape = (v) => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date = v => new Intl.DateTimeFormat('he-IL',{timeZone:'Asia/Jerusalem',dateStyle:'full',timeStyle:'short'}).format(new Date(v));
export function phoneEventSummaryBody(event, deliveries) {
 const hasGoogleEmail=event.google_email_minutes!==undefined && event.google_email_minutes!==null;
 const googleEmailAt=hasGoogleEmail ? new Date(new Date(event.event_start).getTime()-event.google_email_minutes*60000).toISOString() : null;
 const googleEmailBlock=hasGoogleEmail ?
 '<div style="margin:20px 0;padding:16px;border:1px solid #f59e0b;border-radius:10px;background:#fffbeb;"><h3 style="margin-top:0;">תזכורת מייל דרך גוגל</h3>'+
 '<p><strong>נבחרה קבלת תזכורת במייל מ־Google.</strong></p>'+
 '<p><strong>מצב:</strong> ממתינה להפעלה ביומן Google — עדיין לא פעילה.</p>'+
 '<p><strong>זמן ההתראה:</strong> '+escape(event.google_email_minutes)+' דקות לפני האירוע.</p>'+
 '<p><strong>מועד התזכורת המתוכנן:</strong> '+escape(date(googleEmailAt))+'</p>'+
 '<p>יש ללחוץ על הכפתור למטה ולפתוח את היומן באתר לפני מועד התזכורת. לאחר התחברות וחיבור תקין ל־Google, ההגדרה תישמר ביומן ו־Google תהיה אחראית לשליחת המייל. אין להסתמך על תזכורת שמועדה כבר עבר.</p></div>' : '';
 const status=r=>r.ok?'תוזמן בימות המשיח':r.unknown?'התזמון טרם אומת':'לא תוזמן — יש לבדוק באתר';
 return '<div dir="rtl"><h2>האירוע שקבעת בטלפון נשמר</h2>'+
 '<p>כדי להוסיף אותו גם ליומן Google שלך, יש לפתוח את היומן באתר כאשר החיבור ל־Google פעיל.</p>'+
 '<table role="presentation" style="width:100%;border-collapse:collapse;line-height:1.8;">'+
 [['אירוע',event.event_title],['מועד האירוע',date(event.event_start)],...(event.event_location?[['מיקום',event.event_location]]:[]),
 ['מועד הצינתוק',date(event.send_at)],['הקדמה לאירוע',Math.floor(event.minutes_before/60)+' שעות ו־'+event.minutes_before%60+' דקות']]
 .map(([label,value])=>'<tr><td style="padding:6px;font-weight:bold;">'+escape(label)+'</td><td style="padding:6px;">'+escape(value)+'</td></tr>').join('')+
 '</table>'+googleEmailBlock+'<h3>נמענים ומצב התזמון</h3><ul>'+deliveries.map(r=>'<li><span dir="ltr">'+escape(r.phone)+'</span> — '+status(r)+'</li>').join('')+'</ul>'+
 '<p>כניסה לאתר אינה יוצרת צינתוק נוסף. הסנכרון מעדכן את האירוע ביומן Google.</p>'+
 '<p style="text-align:center;margin:28px 0;"><a href="https://pirsum-hamonim.com/GoogleCalendarMonthly" style="display:inline-block;background:#0d9488;color:#fff;text-decoration:none;padding:14px 24px;border-radius:10px;font-weight:bold;">כניסה לאתר לצורך עדכון</a></p></div>';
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
   html:phoneEventSummaryBody(event,deliveries),from_name:'פרסום המונים',raw_html:false,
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
