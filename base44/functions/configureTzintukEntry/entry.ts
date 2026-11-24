import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { phoneEventSummaryBody } from '../../shared/phoneEventSummaryEmail.ts';
import {secrets} from 'base44:runtime';
import {yemotApiCall} from '../../shared/tzintukTasks.ts';
const nativeText='ברוכים הבאים לפרסום המונים לשמיעת התראות היומן הקישו 3 להרשמה לצינתוקים הקישו 7';
const alertText='ממתינה לך התראה על אירוע ביומן לשמיעת ההתראה הקישו 3 להרשמה וניהול צינתוקים הקישו 7';
const endpoint='https://pirsum-hamonim.com/api/functions/yemotIvrAlerts';
function ini(text){return Object.fromEntries(String(text||'').split(/\r?\n/).filter(x=>x.includes('=')&&!x.startsWith(';')).map(x=>{const i=x.indexOf('=');return[x.slice(0,i),x.slice(i+1)]}));}
export default async function(req){
 if(!secrets.get('YEMOT_API_KEY') || req.headers.get('Authorization')!==secrets.get('YEMOT_API_KEY'))return Response.json({error:'Forbidden'},{status:403});
 const body=await req.json().catch(()=>({}));
 if(body.action==='send_calendar4_demo_email'){
  // One authorized sample to the app owner only. Replay never sends a second email.
  const sdkHeaders=new Headers(req.headers); sdkHeaders.delete('Authorization');
  const service=createClientFromRequest(new Request(req.url,{headers:sdkHeaders})).asServiceRole;
  const key='calendar4_demo_email_20261108_g504155003';
  const page=await service.entities.SystemSetting.filter({key},{limit:1});
  if((Array.isArray(page)?page:page.items||[]).length)return Response.json({error:'Demo email was already attempted; no retry was sent'},{status:409});
  await service.entities.SystemSetting.create({key,is_enabled:false});
  const start=new Date(Date.now()+2*86400000);
  const event={event_title:'פגישת תכנון — אירוע לדוגמה',event_start:start.toISOString(),
   event_location:'רחוב רבי עקיבא 15, בני ברק — מיקום לדוגמה',minutes_before:40,
   send_at:new Date(start.getTime()-40*60000).toISOString(),google_email_minutes:30};
  const html='<div dir="rtl" style="padding:14px;background:#eff6ff;border:1px solid #93c5fd;border-radius:10px;"><strong>מייל לדוגמה בלבד</strong><p>לא נוצר אירוע ביומן, לא נקבע צינתוק ולא הופעלה תזכורת Google. כל הפרטים להמחשה בלבד.</p></div>'+
   phoneEventSummaryBody(event,[{phone:'0504155003',ok:true}]);
  const response=await service.functions.invoke('sendEmailViaResend',{to:'g504155003@gmail.com',
   subject:'מייל לדוגמה — סיכום אירוע מהטלפון ותזכורת Google',html,raw_html:false,from_name:'פרסום המונים'});
  const data=response?.data ?? response;
  return Response.json({success:data?.success===true && !!data.messageId && !data.deferred,
   status:data?.status||null,messageId:data?.messageId||null,error:data?.error||null});
 }

 if(body.action==='calendar4_probe'){
  const config=await yemotApiCall('GetTextFile',{what:'ivr2:/4/ext.ini'});
  const c=ini(config.data?.contents);
  const secret=secrets.get('TZINTUK_IVR_SECRET');
  if(!config.ok || c.api_link!==endpoint || c.type!=='api' || !secret || c.api_add_0!=='token='+secret)
   return Response.json({error:'Extension configuration did not match'},{status:409});
  const call=async (phone, extra={})=> {
   const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({token:secret,ApiPhone:phone,ApiExtension:'/4',mode:'calendar4_probe',...extra}),signal:AbortSignal.timeout(10000)});
   return r.ok?await r.text():'';
  };
  const [registered,unregistered]=await Promise.all([call(String(body.phone||'')),call('0500000000')]);
  const probeDay=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(Date.now()+3*86400000)).replace(/[^0-9]/g,'');
  const menu=await call(String(body.phone||''),{probeRecipients:'yes',PcDay:probeDay});
  const [title,place]=await Promise.all([call(String(body.phone||''),{probeVoice:'yes',PcDay:probeDay}),call(String(body.phone||''),{probeVoice:'yes',probePlace:'yes',PcDay:probeDay})]);
  const googleEmail=await call(String(body.phone||''),{probeGoogleEmail:'yes',PcDay:probeDay});
  return Response.json({googleEmailPromptLive:googleEmail.includes('=PcGoogleEmail,'),titlePromptLive:title.includes('=PcTitleOpt,'),placePromptLive:place.includes('=PcPlaceOpt,'),recipientMenuLive:menu.includes('=PcRecipients,'),extraRecipientChoice:menu.includes('לבחירת מספרים נוספים'),verifiedPhoneStartsWithDate:registered.includes('=PcDay,'), asksForCode:registered.includes('=PcCode,'), unverifiedMessageUpdated:unregistered.includes('יש לאמת תחילה את המספר הראשי')});
 }

 if(body.action==='calendar4_inspect' || body.action==='calendar4_install'){
  const title='פרסום המונים - קביעת אירוע';
  const get=await yemotApiCall('GetTextFile',{what:'ivr2:/4/ext.ini'});
  const c=ini(get.data?.contents);
  const missing=!get.ok && !get.inconclusive && /not exist|not found|לא קיים|לא נמצא/i.test(get.error||'');
  const managed=get.ok && c.title===title && c.type==='api' && c.api_link===endpoint;
  if(body.action==='calendar4_inspect')return Response.json({missing,managed,occupied:get.ok&&!managed,verified:get.ok||missing});
  if(managed)return Response.json({ok:true,already_configured:true});
  if(!missing)return Response.json({error:'שלוחה 4 תפוסה או שלא ניתן לאמת שהיא פנויה'},{status:409});
  const secret=secrets.get('TZINTUK_IVR_SECRET');
  if(!secret)return Response.json({error:'IVR secret missing'},{status:400});
  const probe=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
   body:new URLSearchParams({token:secret,ApiPhone:'0500000000',ApiExtension:'/4'}),signal:AbortSignal.timeout(10000)});
  if(!probe.ok || !(await probe.text()).includes('לאמת תחילה את המספר הראשי'))return Response.json({error:'Published route not verified'},{status:409});
  const result=await yemotApiCall('UpdateExtension',{path:'ivr2:/4',type:'api',title,voice:'ymSimcha',
   check_api:'no',api_link:endpoint,api_url_post:'yes',api_add_0:'token='+secret,api_log:'no',api_hangup_send:'no'});
  if(!result.ok)return Response.json({error:'לא ניתן לאשר את חיבור השלוחה'},{status:502});
  const verify=await yemotApiCall('GetTextFile',{what:'ivr2:/4/ext.ini'});
  const actual=ini(verify.data?.contents);
  const ok=verify.ok && actual.type==='api' && actual.api_link===endpoint && actual.api_add_0==='token='+secret;
  return Response.json({ok},{status:ok?200:502});
 }
 const root=await yemotApiCall('GetTextFile',{what:'ivr2:/ext.ini'});
 if(!root.ok)return Response.json({error:'Cannot read native entry'},{status:502});
 const config=ini(root.data?.contents);
 if(body.action==='inspect')return Response.json({native:config.type==='menu',check_api:config.check_api||'no',secret_matches:config.api_add_0==='token='+secrets.get('TZINTUK_IVR_SECRET')});
 if(body.action==='disable'){
  const r=await yemotApiCall('UpdateExtension',{path:'ivr2:/',type:'menu',check_api:'no'});
  return Response.json({ok:r.ok});
 }
 if(body.action==='verify'){
  const checks=[];
  for(const path of ['','8','9','8/3','8/7','9/3','9/7']){
   const r=await yemotApiCall('GetTextFile',{what:'ivr2:/'+(path?path+'/':'')+'ext.ini'});
   const c=ini(r.data?.contents);
   checks.push({path:path||'/',ok:r.ok,type:c.type,check_api:c.check_api,api_goto:c.api_goto,api_error_goto:c.api_error_goto,go_to_folder:c.go_to_folder,personal_notice:!!c.menu_voice?.includes('ממתינה לך התראה')});
  }
  return Response.json({checks});
 }
 if(body.action!=='apply')return Response.json({error:'Unknown action'},{status:400});
 if(config.type!=='menu')return Response.json({error:'Entry must remain a native menu'},{status:409});
 const secret=secrets.get('TZINTUK_IVR_SECRET');
 if(!secret)return Response.json({error:'IVR secret missing'},{status:400});
 // Probe the already-published check protocol before enabling it on the live line.
 const probe=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
   body:new URLSearchParams({token:secret,mode:'entry_check',ApiPhone:'0500000000',ApiExtension:'/'}),signal:AbortSignal.timeout(12000)});
 if(!probe.ok || (await probe.text()).trim()!=='OK')return Response.json({error:'Published entry check not ready; line unchanged'},{status:409});
 const expected={'8':'פרסום המונים - תפריט גיבוי מקומי','9':'פרסום המונים - הודעת התראה אישית'};
 for(const path of ['8','9']){
  const r=await yemotApiCall('GetTextFile',{what:'ivr2:/'+path+'/ext.ini'});
  if(r.ok && ini(r.data?.contents).title!==expected[path])return Response.json({error:'Reserved folder already used: '+path},{status:409});
  if(!r.ok && (r.inconclusive || !/not exist|not found/i.test(r.error||'')))return Response.json({error:'Could not verify free folder '+path},{status:502});
 }
 // Backup contains native menu fields only, never the IVR token.
 const safe=['type','title','digits','again','say_menu_voice','menu_voice','voice'].filter(k=>config[k]!==undefined).map(k=>k+'='+config[k]).join('\n');
 const backup=await yemotApiCall('UploadTextFile',{what:'ivr2:/entry-native-menu-backup-20261101.ini',contents:safe+'\ncheck_api=no\n'});
 if(!backup.ok)return Response.json({error:'Cannot save native-menu backup'},{status:502});
 for(const path of ['8','9']){
  const r=await yemotApiCall('UpdateExtension',{path:'ivr2:/'+path,type:'menu',title:expected[path],digits:'1',again:'0',
   check_api:'no',say_menu_voice:'yes',menu_voice:path==='9'?alertText:nativeText,voice:'ymSimcha'});
  if(!r.ok)return Response.json({error:'Native menu preparation failed: '+path},{status:502});
  for(const digit of ['3','7']){
   const route=await yemotApiCall('UpdateExtension',{path:'ivr2:/'+path+'/'+digit,type:'go_to_folder',check_api:'no',go_to_folder:'/'+digit});
   if(!route.ok)return Response.json({error:'Native routing preparation failed'},{status:502});
  }
 }
 // Root changes last: both the normal menu and all fallback routes already exist.
 const enable=await yemotApiCall('UpdateExtension',{path:'ivr2:/',type:'menu',check_api:'yes',check_api_every_entry:'yes',
  api_link:endpoint,api_url_post:'yes',api_add_0:'token='+secret,api_add_1:'mode=entry_check',api_goto:'/9',api_error_goto:'/8',api_log:'no'});
 return Response.json({ok:enable.ok,error:enable.error||null});
}