import { secrets } from 'base44:runtime';
import { yemotApiCall } from '../../shared/tzintukTasks.ts';
import handler from '../yemotIvrAlerts/entry.ts';
export default async function(req) {
 if(!secrets.get('YEMOT_API_KEY') || req.headers.get('Authorization')!==secrets.get('YEMOT_API_KEY')) return Response.json({error:'Forbidden'},{status:403});
 const secret=secrets.get('TZINTUK_IVR_SECRET');
 const installed=await yemotApiCall('GetTextFile',{what:'ivr2:/ext.ini'});
 const config=Object.fromEntries(String(installed.data?.contents||'').split(/\r?\n/).filter(x=>x.includes('=')).map(x=>{const i=x.indexOf('=');return [x.slice(0,i),x.slice(i+1)]}));
 const results=[];
 for(const ct of ['application/x-www-form-urlencoded','text/plain','application/octet-stream']){
  const started=Date.now();
  const body=new URLSearchParams({token:secret||'',ApiPhone:'0504155003',ApiExtension:'/',ApiCallId:'server-diagnostic',ApiTime:String(Math.floor(Date.now()/1000))}).toString();
  const r=await handler(new Request('https://pirsum-hamonim.com/api/functions/yemotIvrAlerts',{method:'POST',headers:{'content-type':ct,'user-agent':'yemot-core-api/1.0'},body}));
  const answer=await r.text();
  results.push({ct,status:r.status,ms:Date.now()-started,length:answer.length,is_read:answer.startsWith('read='),is_error:answer.includes('אירעה שגיאה'),is_unauthorized:answer.includes('אינו זמין'),menu:answer.includes('הקש 3')&&answer.includes('הקש 7')});
 }
 return Response.json({installed:{ok:installed.ok,type:config.type,post:config.api_url_post,url:config.api_link,secret_matches:config.api_add_0==='token='+secret},results});
}
