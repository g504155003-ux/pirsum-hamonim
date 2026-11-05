import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from 'base44:runtime';
import { sanitizeYemotText } from '../../shared/tzintuk.ts';
const send=s=>new Response(s,{headers:{'Content-Type':'text/plain; charset=utf-8'}});
const t=s=>'t-'+sanitizeYemotText(s);
const ask=(n,s)=>send('read='+t(s)+'=Vr'+n+',,record,/1,,no,no,,1,45');
const options=(n,s)=>send('read='+t(s)+'=Vm'+n+',no,1,1,7,NO,yes,no,,012345');
const parse=s=>{try{return JSON.parse(s||'[]')}catch{return []}};
const help=' לפרטים נוספים הקישו 1, לעסק הבא 2, לשמיעת מספר הטלפון 3, לחיפוש חדש 4, לשאלת המשך 5, לחזרה לתפריט הראשי 0';
const spokenBusinessName=name=>String(name||'').trim().split(/\s+/).filter(Boolean).join(', ');
const intro=(b,i,total)=>'עסק '+(i+1)+' מתוך '+total+'. שם העסק הוא, '+spokenBusinessName(b.name)+'. מידע על העסק, '+String(b.description||'').slice(0,150)+(b.active_promotion?' יש לעסק מבצע פעיל.':'');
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
 try {
 const p=Object.fromEntries(new URL(req.url).searchParams);
 if(req.method==='POST')Object.assign(p,Object.fromEntries(new URLSearchParams(await req.text())));
 const secret=secrets.get('VOICE_SEARCH_IVR_SECRET');
 if(!secret||p.token!==secret)return send('id_list_message='+t('השירות אינו זמין'));
 if(p.hangup==='yes')return send('');
 if(!['/1','1','/1/'].includes(String(p.ApiExtension||'')))return send('go_to_folder=/');
 const callId=String(p.ApiCallId||'');
 if(!/^[a-zA-Z0-9_-]{6,130}$/.test(callId))return send('id_list_message='+t('שגיאת זיהוי שיחה'));
 const api=createClientFromRequest(req).asServiceRole;
 const prior=await api.entities.VoiceSearchSession.filter({call_key:callId},'-created_date',1);
 let session=prior?.[0]&&Date.now()-Date.parse(prior[0].updated_at)<3600000?prior[0]:null;
 const history=parse(session?.history), businesses=parse(session?.results);
 const cursor=Math.min(Math.max(0,Number(session?.cursor||0)),Math.max(businesses.length-1,0));
 const fields=Object.keys(p).map(k=>{
  const m=k.match(/^V(r|m)([0-9]+)$/);return m?{key:k,type:m[1],n:Number(m[2])}:null;
 }).filter(Boolean).sort((x,y)=>y.n-x.n);
 const latest=fields[0],round=(latest?.n||0)+1;
 if(!latest)return ask(1,'ברוכים הבאים לחיפוש העסקים החכם של פרסום המונים. אמרו איזה עסק או שירות אתם מחפשים. בסיום הבקשה נא להקיש על סולמית');
 if(round>35)return send('id_list_message='+t('לצורך חיפוש נוסף נא לחייג שוב'));
 const save=async data=>{
  const obj={...data,call_key:callId,updated_at:new Date().toISOString()};
  session=session?.id?await api.entities.VoiceSearchSession.update(session.id,obj):await api.entities.VoiceSearchSession.create(obj);
 };
 if(latest.type==='m'){
  const choice=String(p[latest.key]||'');
  if(choice==='0')return send('go_to_folder=/');
  if(choice==='4')return ask(round,'אמרו חיפוש חדש. בסיום הבקשה הקישו סולמית');
  if(choice==='5')return ask(round,'אמרו שאלת המשך. בסיום הבקשה הקישו סולמית');
  if(!businesses.length)return options(round,'לא נמצאו תוצאות. לחיפוש חדש הקישו 4, לשאלת המשך 5, לתפריט הראשי 0');
  if(choice==='2'){
   const next=(cursor+1)%businesses.length;
   await save({cursor:next,history:JSON.stringify(history),results:JSON.stringify(businesses)});
   return options(round,intro(businesses[next],next,businesses.length)+help);
  }
  const b=businesses[cursor];
  if(choice==='3')return options(round,(b.phone?'הטלפון הוא '+b.phone.split('').join(' '):'מספר הטלפון אינו מופיע באתר')+help);
  return options(round,intro(b,cursor,businesses.length)+help);
 }
 const path=String(p[latest.key]||'');
 if(!(path.startsWith('/1/') && path.toLowerCase().endsWith('.wav') && /^[a-zA-Z0-9_-]{1,90}$/.test(path.slice(3,-4))))
   return ask(round,'לא התקבלה הקלטה. נא לומר את הבקשה ובסיומה להקיש סולמית');
 if(session?.last_record===path)return options(round,'הבקשה כבר טופלה'+help);
 const query=await transcribe(api,path);
 if(query.length<3)return ask(round,'ההקלטה לא זוהתה. נא לנסות שוב ובסיום להקיש סולמית');
 const results=await findBusinesses(api,history,query);
 await save({history:JSON.stringify(results.history),results:JSON.stringify(results.businesses),cursor:0,last_record:path});
 return results.businesses.length?options(round,'נמצאו '+results.businesses.length+' עסקים. '+intro(results.businesses[0],0,results.businesses.length)+help)
 :options(round,'לא נמצאו עסקים מתאימים. לחיפוש חדש הקישו 4, לשאלת המשך 5, לתפריט הראשי 0');
 }catch(e){
  console.error('Voice search failure:',String(e?.message||e).slice(0,120));
  return send('id_list_message='+t('אירעה תקלה זמנית בחיפוש. נא לנסות שוב מאוחר יותר'));
 }
}
