import React, {useEffect,useState} from 'react';
import {base44} from '@/api/base44Client';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
export default function TzintukRecipients(){
 const [recipients,setRecipients]=useState([]),[phone,setPhone]=useState(''),[label,setLabel]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const call=async body=>{const response=await base44.functions.invoke('manageTzintukRecipients',body);const data=response?.data??response;if(data.error)throw new Error(data.error);return data};
 const load=async()=>setRecipients((await call({action:'list'})).recipients||[]);
 useEffect(()=>{load().catch(()=>setMessage('טעינת הנמענים נכשלה'));},[]);
 const act=async body=>{setBusy(true);setMessage('');try{const result=await call(body);setMessage(result.warning||result.instructions||'הפעולה הושלמה');if(body.action==='add'){setPhone('');setLabel('')}await load()}catch(e){setMessage(e?.response?.data?.error||e.message||'הפעולה נכשלה')}finally{setBusy(false)}};
 return <section className="bg-white rounded-3xl p-6 mt-6 shadow-sm space-y-4" dir="rtl">
  <h2 className="text-lg font-bold">נמענים נוספים ליומן</h2>
  <p className="text-sm text-slate-600">אפשר לצרף כמה בני משפחה לאירועי היומן הראשי. לאחר הוספת מספר, הנמען יחייג ממנו ל־083132324, יקיש 7 ויאשר הרשמה. כל נמען יכול לבקש תזכורת נוספת עבור עצמו בלבד. השיוך חל על תזכורות חדשות שיישמרו לאחר האימות.</p>
  <div className="flex flex-wrap gap-2"><Input aria-label="שם הנמען" placeholder="שם הנמען" value={label} onChange={e=>setLabel(e.target.value)}/><Input aria-label="טלפון נמען נוסף" placeholder="מספר טלפון" inputMode="tel" value={phone} onChange={e=>setPhone(e.target.value)}/><Button disabled={busy||!phone} onClick={()=>act({action:'add',phone,label,calendar_id:'primary'})}>הוסף נמען</Button></div>
  {recipients.filter(r=>r.status!=='disabled').map(r=><div key={r.id} className="border rounded-xl p-3 space-y-2"><p>{r.label} · <span dir="ltr">{r.phone}</span></p><p className="text-sm">{r.status==='active'?'הרשמה מאומתת ופעילה':'ממתין לחיוג והרשמה בשלוחה 7'}</p><div className="flex gap-2"><Button disabled={busy} variant="outline" onClick={()=>act({action:'verify',id:r.id})}>בדיקת הרשמה</Button><Button disabled={busy} variant="outline" onClick={()=>act({action:'disable',id:r.id})}>הסר מהיומן ובטל תזכורות</Button></div></div>)}
  {message&&<p role="status" className="text-sm bg-slate-100 p-3 rounded-xl">{message}</p>}
 </section>
}
