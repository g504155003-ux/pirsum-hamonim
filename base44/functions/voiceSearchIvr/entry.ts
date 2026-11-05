import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { sanitizeYemotText } from '../../shared/tzintuk.ts';
const send=s=>new Response(s,{headers:{'Content-Type':'text/plain; charset=utf-8'}});
const t=s=>'t-'+sanitizeYemotText(s);
const ask=(n,s)=>send('read='+t(s)+'=Vr'+n+',,record,/1,,no,no,,1,45');
const options=(n,s)=>send('read='+t(s)+'=Vm'+n+',no,1,1,7,NO,yes,no,,012345');
const parse=s=>{try{return JSON.parse(s||'[]')}catch{return []}};
const help=' לפרטים נוספים הקישו 1, לעסק הבא 2, לשמיעת מספר הטלפון 3, לחיפוש חדש 4, לשאלת המשך 5, לחזרה לתפריט הראשי 0';
const intro=(b,i,total)=>'עסק '+(i+1)+' מתוך '+total+' '+b.name+'. '+String(b.description||'').slice(0,150)+(b.active_promotion?' יש לעסק מבצע פעיל.':'');
async function transcribe(api,path){
 const key=secrets.get('YEMOT_API_KEY');
 const r=await fetch('https://www.call2all.co.il/ym/api/DownloadFile',{
  method:'POST',headers:{Authorization:key,'Content-Type':'application/x-www-form-urlencoded'},
  body:new URLSearchParams({path:'ivr2:'+path}),signal:AbortSignal.timeout(18000)});
 if(!r.ok)throw Error('Voice download failed');
 const bytes=await r.arrayBuffer();
 if(bytes.byteLength<800||bytes.byteLength>5000000)throw Error('Voice size invalid');
 const upload=await api.integrations.Core.UploadPrivateFile({file:new File([bytes],'voice.wav',{type:'audio/wav'})});
 const url=await api.integrations.Core.CreateFileSignedUrl({file_uri:upload.file_uri,expires_in:300});
 const result=await api.integrations.Core.TranscribeAudio({audio_url:url.signed_url});
 return String(typeof result==='string'?result:result?.transcript||'').trim().slice(0,400);
}
async function findBusinesses(api,history,query){
 const messages=[...history,{role:'user',content:query}].slice(-8);
 const response=await api.functions.invoke('agentSearchV5',{messages,mode:'search'});
 if(!response?.data||response.data.error)throw Error('Business search failed');
 const businesses=(response.data.related_businesses||[]).slice(0,8).map(b=>({
  name:String(b.name||''),description:String(b.description||''),
  phone:String(b.phone_numbers?.[0]?.number||''),active_promotion:!!b.active_promotion
 }));
 return {businesses,history:[...messages,{role:'assistant',content:String(response.data.content||'').slice(0,800)}].slice(-8)};
}
export default async function(req){
 const p=Object.fromEntries(new URL(req.url).searchParams);
 if(req.method==='POST')Object.assign(p,Object.fromEntries(new URLSearchParams(await req.text())));
 if(p.token!==secrets.get('TZINTUK_IVR_SECRET'))return send('id_list_message='+t('השירות אינו זמין'));
 if(!p.Vr1&&!p.Vm1)return ask(1,'ברוכים הבאים לחיפוש עסקים של פרסום המונים. אמרו מה אתם מחפשים. בסיום הבקשה נא להקיש על סולמית');
 return send('id_list_message='+t('החיפוש אינו זמין כעת'));
}
