// Explicit email reminders are owned and delivered by Google, not by the site's mail sender.
export function validateGoogleEmailMinutes(value) {
 if(value===undefined || value===null) return null;
 if(typeof value!=='number' || !Number.isInteger(value) || value<0 || value>40320)
  throw new Error('זמן תזכורת המייל חייב להיות בין אפס דקות לארבעה שבועות');
 return value;
}
export function mergeGoogleEmailReminder(defaults, minutes) {
 const out=[];
 for(const r of [...defaults,{method:'email',minutes}]) {
  if(!['email','popup'].includes(r.method)||!Number.isInteger(r.minutes))continue;
  if(!out.some(x=>x.method===r.method && x.minutes===r.minutes))out.push({method:r.method,minutes:r.minutes});
 }
 if(out.length>5) throw new Error('ליומן כבר מוגדרות חמש תזכורות. יש להתאים את ברירות המחדל לפני הוספת תזכורת מייל נוספת');
 return {useDefault:false,overrides:out};
}
export async function googleEmailReminder(accessToken,value) {
 const minutes=validateGoogleEmailMinutes(value);
 if(minutes===null)return undefined;
 const r=await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=1',{
  headers:{Authorization:'Bearer '+accessToken},signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw new Error('לא הצלחנו לקרוא את ברירות המחדל של היומן. תזכורת המייל לא נשמרה; נסה שוב.');
 const calendar=await r.json();
 return mergeGoogleEmailReminder(calendar.defaultReminders || [],minutes);
}
