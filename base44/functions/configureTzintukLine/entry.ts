import { secrets } from 'base44:runtime';
import { yemotApiCall } from '../../shared/tzintukTasks.ts';
export default async function(req){
 const key=secrets.get('YEMOT_API_KEY');
 if(!key || req.headers.get('Authorization')!==key) return Response.json({error:'Forbidden'},{status:403});
 const body=await req.json().catch(()=>({}));
 if(body.action==='inspect') {
   const result=await yemotApiCall('GetTextFile',{what:'ivr2:/ext.ini'});
   return Response.json({ok:result.ok,keys:Object.keys(result.data || {}),error:result.error,root_type_api:String(result.data?.contents || '').includes('type=api'),ivr_secret_present:!!secrets.get('TZINTUK_IVR_SECRET')});
 }
 if(body.action==='probe'){
   const secret=secrets.get('TZINTUK_IVR_SECRET');
   const responses=[];
   for(const token of ['',secret]){
    const r=await fetch('https://pirsum-hamonim.com/api/functions/yemotIvrAlerts',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({token:token||'',ApiPhone:'0500000000',ApiExtension:'3'})});
    const txt=await r.text();
    responses.push({authenticated:!!token,status:r.status,is_plain:(r.headers.get('content-type')||'').includes('text/plain'),general:txt.includes('אינו זמין'),denied:txt.includes('אין לך הרשאה'),length:txt.length});
   }
   return Response.json({responses});
 }
 if(body.action==='verify') {
   const checks=[];
   for(const path of ['ivr2:/ext.ini','ivr2:/3/ext.ini','ivr2:/7/ext.ini']) {
     const r=await yemotApiCall('GetTextFile',{what:path});
     const text=String(r.data?.contents || r.data?.content || '');
     checks.push({path,ok:r.ok,api:text.includes('type=api'),post:text.includes('api_url_post=yes'),secret:text.includes('token='+secrets.get('TZINTUK_IVR_SECRET')),logs_disabled:text.includes('api_log=no')});
   }
   return Response.json({checks});
 }
 if(body.action==='configure'){
   const secret=secrets.get('TZINTUK_IVR_SECRET');
   if(!secret) return Response.json({error:'missing IVR secret'},{status:400});
   const results=[];
   for(const path of ['ivr2:/','ivr2:/3','ivr2:/7']){
    const r=await yemotApiCall('UpdateExtension',{path,type:'api',title:path==='ivr2:/'?'פרסום המונים - תזכורות יומן':path==='ivr2:/3'?'הקראת התראות יומן':'הרשמה לצינתוקים',
      api_link:'https://pirsum-hamonim.com/api/functions/yemotIvrAlerts',api_url_post:'yes',api_add_0:'token='+secret,api_hangup_send:'no',api_log:'no',voice:'ymSimcha'});
    results.push({path,ok:r.ok,error:r.error});
    if(!r.ok) break;
   }
   return Response.json({results});
 }
 return Response.json({error:'Unknown action'},{status:400});
}
