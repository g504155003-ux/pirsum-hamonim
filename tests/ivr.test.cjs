const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict'),crypto=require('node:crypto').webcrypto;
let state, api, calls, creation={ok:true,taskId:123}, cancellation={ok:true};
const matches=(x,q)=>Object.entries(q||{}).every(([k,v])=>{
 if(k==='$or')return v.some(y=>matches(x,y)); if(k==='$and')return v.every(y=>matches(x,y));
 if(v && typeof v==='object' && !Array.isArray(v))return Object.entries(v).every(([op,z])=>{
 const a=x[k];return op==='$in'?z.includes(a):op==='$ne'?a!==z:op==='$gt'?a>z:op==='$lt'?a<z:op==='$lte'?a<=z:op==='$exists'?(a!==undefined)===z:false;
 }); return v===null?x[k]==null:x[k]===v;
});
const entities=new Proxy({}, {get:(_,name)=>({
 list:async()=>({items:state[name]||[]}),
 filter:async(q,o)=>({items:(state[name]||[]).filter(x=>matches(x,q)).slice(0,o?.limit||500)}),
 count:async q=>(state[name]||[]).filter(x=>matches(x,q)).length,
 get:async id=>(state[name]||[]).find(x=>x.id===id),
 create:async doc=>{const x={...doc,id:'r'+(state[name]||[]).length};(state[name]||=[]).push(x);return x},
 update:async(id,doc)=>{const x=(state[name]||[]).find(x=>x.id===id);assert(x);Object.assign(x,doc);return {...x}},
 updateMany:async(q,d)=>{for(const x of state[name]||[])if(matches(x,q))Object.assign(x,d.$set);},
})});
const client={auth:{me:async()=>null},asServiceRole:{entities}};
const cache={};
const tasks={getTaskData:async()=>({ok:true,data:{active:1}}),updateRunTzintukTaskTime:async()=>({ok:true}),yemotApiCall:async(cmd,data)=>{calls.push({cmd,data});return api(cmd,data)},createRunTzintukTask:async data=>{calls.push({cmd:'CreateTask',data});return creation},removeYemotTask:async id=>{calls.push({cmd:'RemoveTask',id});return cancellation}};
function load(file) {
 if(cache[file])return cache[file].exports;
 const module={exports:{}};cache[file]=module;
 const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const req=id=>id.startsWith('npm:')?{createClientFromRequest:()=>client}:id==='base44:runtime'?{secrets:{get:()=> 'test-secret'}}:id.endsWith('tzintukTasks.ts')?tasks:id.endsWith('ivrTranscription.ts')?{transcribeIvrRecording:async(_,path)=>path.includes('place')?'בני ברק':'פגישת תכנון'}:load(require('path').resolve(require('path').dirname(file),id));
 vm.runInNewContext('(function(require,module,exports){'+code+'\n})',{Response,Request,URL,URLSearchParams,Intl,Date,crypto,console,TextEncoder,Set,Map,setTimeout,clearTimeout,AbortSignal,fetch:async()=>Response.json({id:"g1",summary:"Selected event",start:{dateTime:new Date(Date.now()+7200000).toISOString()},end:{dateTime:new Date(Date.now()+10800000).toISOString()}})})(req,module,module.exports);
 return module.exports;
}
const handler=load(require('path').resolve('base44/functions/yemotIvrAlerts/entry.ts')).default;
function reset() {
 calls=[]; creation={ok:true,taskId:123};cancellation={ok:true};
 state={TzintukSettings:[{id:'s',user_id:'owner',phone:'0501111111',phone_verified:true,list_membership_verified:true,service_enabled:true}],
 TzintukRecipient:[],TzintukListAssignment:[{user_id:'owner',yemot_list:'91001'}],SystemSetting:[{key:'tzintuk_simulation_mode',is_enabled:false}],
 TzintukReminder:[{id:'event',user_id:'owner',calendar_id:'primary',event_id:'g1',event_title:'אירוע בדיקה',event_description:'פרטי הבדיקה',event_location:'ירושלים',event_start:new Date(Date.now()+7200000).toISOString(),send_at:new Date(Date.now()-60000).toISOString(),status:'sent'}]};
 api=async(cmd)=>cmd==='TzintukimListManagement'?{ok:true,data:{enteres:[{phone:'0501111111',active:1}]}}:{ok:true,data:{}};
}
async function request(p={}) {const r=await handler(new Request('https://test/ivr',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({token:'test-secret',ApiPhone:'0501111111',ApiExtension:'3',...p})}));return r.text();}
(async()=>{
 reset();
 const phoneCalendar=load(require('path').resolve('base44/shared/phoneCalendar.ts'));
 assert.equal(phoneCalendar.parsePhoneLead('0040'),40);
 assert.equal(phoneCalendar.parsePhoneLead('2340'),1420);
 assert.equal(phoneCalendar.parsePhoneLead('0060'),null);
 assert.equal(phoneCalendar.parsePhoneLead('40'),null);
 assert.equal(phoneCalendar.parsePhoneEventTime('31022027','1400'),null);
 assert.equal(phoneCalendar.parsePhoneEventTime('10022027','1400').toISOString(),'2027-02-10T12:00:00.000Z');
 const next=new Date(Date.now()+3*86400000).toISOString().slice(0,10).split('-').reverse().join('');
 const p4={ApiExtension:'/4',ApiCallId:'call4',PcDay:next,PcTime:'1230',PcTitleOpt:'2',PcPlaceOpt:'2',PcLead:'2340',PcGoogleEmail:'2',PcRecipients:'1'};
 assert.match(await request({...p4,ApiPhone:'0502222222'}),/לאמת תחילה את המספר הראשי/);
 assert.match(await request({ApiExtension:'/4'}),/תאריך בשמונה ספרות/);
 const confirm4=await request(p4); assert.match(confirm4,/לאישור הקש אחת/);
 p4[confirm4.match(/=(PcConfirm[0-9a-f]+),/)[1]]='1';
 assert.equal(calls.length,0);
 assert.match(await request(p4),/הצינתוק נקבע/);
 assert.equal(state.TzintukReminder.at(-1).minutes_before,1420);
 assert.equal(state.TzintukReminder.at(-1).phone_google_pending,true);
 assert.equal(calls.filter(c=>c.cmd==='CreateTask').length,1);
 assert.match(await request(p4),/כבר נשמר/);
 assert.equal(calls.filter(c=>c.cmd==='CreateTask').length,1);
 reset();
 state.TzintukRecipient=[{id:'family4',user_id:'owner',calendar_id:'primary',status:'active',phone:'0502222222',phone_verified:true,membership_verified:true,yemot_list:'family-list'}];
 const shared=[{active:1,phone:'0501111111'},{active:1,phone:'0509999999'}];
 api=async(cmd,data)=>({ok:true,data:{enteres:data.TzintukimList==='91001'?shared:data.TzintukimList==='family-list'?[{active:1,phone:'0502222222'}]:[{active:1,phone:'0501111111'}]}});
 const p4multi={ApiExtension:'/4',ApiCallId:'multi4',PcDay:next,PcTime:'1230',PcTitleOpt:'2',PcPlaceOpt:'2',PcLead:'0040',PcGoogleEmail:'2',PcRecipients:'3'};
 let menu4=await request(p4multi);assert.match(menu4,/2222/);
 p4multi[menu4.match(/=(PcPick[0-9a-f]+),/)[1]]='11';
 menu4=await request(p4multi);assert.match(menu4,/1111 וגם 2222/);
 p4multi[menu4.match(/=(PcConfirm[0-9a-f]+),/)[1]]='1';
 assert.match(await request(p4multi),/נקבע לכל המספרים/);
 assert.equal(calls.filter(x=>x.cmd==='CreateTask').length,2);
 assert.ok(!calls.some(x=>x.cmd==='CreateTask' && x.data.list==='91001'));
 assert.equal(state.TzintukReminder.at(-1).event_id,state.TzintukReminder.at(-2).event_id);
 reset();
 const voice4={ApiExtension:'/4',ApiCallId:'voice4',PcDay:next,PcTime:'1230'};
 assert.match(await request(voice4),/=PcTitleOpt,/);
 assert.match(await request({...voice4,PcTitleOpt:'1'}),/=PcTitleRec1,,record,\/4/);
 assert.match(await request({...voice4,PcTitleOpt:'1',PcTitleRec1:'/4/name.wav'}),/פגישת תכנון.*PcTitleReview1/);
 Object.assign(voice4,{PcTitleOpt:'1',PcTitleRec1:'/4/name.wav',PcTitleReview1:'1'});
 assert.match(await request(voice4),/ללא מיקום.*PcPlaceOpt/);
 Object.assign(voice4,{PcPlaceOpt:'1',PcPlaceRec1:'/4/place.wav'});
 assert.match(await request(voice4),/בני ברק.*PcPlaceReview1/);
 Object.assign(voice4,{PcPlaceReview1:'1',PcLead:'0040',PcGoogleEmail:'2',PcRecipients:'1'});
 const voiceConfirm=await request(voice4);
 assert.match(voiceConfirm,/פגישת תכנון.*בני ברק/);
 voice4[voiceConfirm.match(/=(PcConfirm[0-9a-f]+),/)[1]]='1';
 assert.match(await request(voice4),/הצינתוק נקבע/);
 assert.equal(state.TzintukReminder.at(-1).event_title,'פגישת תכנון');
 assert.equal(state.TzintukReminder.at(-1).event_location,'בני ברק');
 reset();
 state.User=[{id:'owner',email:'owner@example.invalid'}];
 let emailCalls=[];
 client.asServiceRole.functions={invoke:async(name,payload)=>{
   emailCalls.push({name,payload});
   return {data:{success:true,messageId:'email-123',status:'sent'}};
 }};
 const emailRun={...p4,ApiCallId:'email-call-4'};
 const emailDone=await request(emailRun);
 assert.match(emailDone,/נשלח אליך מייל/);
 assert.equal(emailCalls.length,1);assert.equal(emailCalls[0].name,'sendEmailViaResend');
 assert.equal(emailCalls[0].payload.to,'owner@example.invalid');
 assert.equal(emailCalls[0].payload.raw_html,false);
 assert.match(emailCalls[0].payload.html,/כניסה לאתר לצורך עדכון/);
 assert.match(emailCalls[0].payload.html,/GoogleCalendarMonthly/);
 assert.equal(state.TzintukReminder.at(-1).phone_summary_email_status,'sent');
 await request(emailRun);assert.equal(emailCalls.length,1);
 reset();state.User=[{id:'owner',email:'owner@example.invalid'}];
 client.asServiceRole.functions={invoke:async()=>{throw new Error('simulated mail timeout')}};
 const failedEmail=await request({...p4,ApiCallId:'email-timeout-4'});
 assert.match(failedEmail,/לא הצלחנו לאשר את שליחת המייל/);
 assert.equal(state.TzintukReminder.at(-1).yemot_sync_status,'ok');
 assert.equal(state.TzintukReminder.at(-1).phone_summary_email_status,'unknown');
 const summaryEmail=load(require('path').resolve('base44/shared/phoneEventSummaryEmail.ts'));
 const html=summaryEmail.phoneEventSummaryBody({...state.TzintukReminder.at(-1),event_title:'<script>bad</script>',event_location:'<b>place</b>'},[{phone:'0501111111',ok:false,unknown:true}]);
 assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>'));assert.match(html,/התזמון טרם אומת/);
 console.log('PASS: account-owned system-template email, correct button, acknowledged-send announcement, duplicate suppression, timeout preserves scheduled task and HTML escaping.');
 reset();
 const googleMail4={...p4,ApiCallId:'google-mail-only4',PcGoogleEmail:'1',PcEmailLead:'0010'};
 for(const k of Object.keys(googleMail4))if(k.startsWith('PcConfirm'))delete googleMail4[k];
 const gmConfirm=await request(googleMail4);assert.match(gmConfirm,/תזכורת מייל דרך גוגל 10 דקות/);
 googleMail4[gmConfirm.match(/=(PcConfirm[0-9a-f]+),/)[1]]='1';
 await request(googleMail4);
 assert.equal(state.TzintukReminder.at(-1).google_email_minutes,10);
 console.log('PASS: optional Google email reminder recorded from IVR for later authenticated sync.');
 const googleStatusHtml=summaryEmail.phoneEventSummaryBody({...state.TzintukReminder.at(-1),google_email_minutes:10},[]);
 assert.match(googleStatusHtml,/נבחרה קבלת תזכורת במייל/);
 assert.match(googleStatusHtml,/ממתינה להפעלה ביומן Google — עדיין לא פעילה/);
 assert.match(googleStatusHtml,/מועד התזכורת המתוכנן/);
 assert.ok(!summaryEmail.phoneEventSummaryBody({...state.TzintukReminder.at(-1),google_email_minutes:null},[]).includes('נבחרה קבלת תזכורת במייל'));
 console.log('PASS: phone calendar input, owner authentication, confirmation, local save and duplicate call suppression.');
 reset(); assert.match(await request({ApiExtension:''}),/ממתינה לך הודעה על אירוע ביומן Google/);
 assert.match(await request(),/אירוע בדיקה.*פרטי הבדיקה.*לביטול תזכורת נוספת/);
 assert.match(await request({token:''}),/אינו זמין/);
 assert.doesNotMatch(await request({ApiPhone:'0502222222'}),/אירוע בדיקה/);
 for (const extension of ['', '/', '/8', '/9']) {
   assert.match(await request({ApiExtension:extension,IvrC1:'2'}),/^go_to_folder=\/2$/);
 }
 assert.match(await request({ApiExtension:'',IvrC1:'7'}),/go_to_folder=\/7/);
 reset();assert.match(await request({IvrM1e0:'3'}),/הזן בעוד כמה דקות/);
 assert.match(await request({IvrM1e0:'3',IvrMin2e0:'20'}),/תקבל צינתוק בעוד כ 20/);
 assert.equal(calls.filter(x=>x.cmd==='CreateTask').length,1);
 assert.equal(state.TzintukReminder[1].recipient_phone,'0501111111');
 assert.match(await request({IvrMin3e0:'20'}),/כבר קיימת/);
 assert.equal(calls.filter(x=>x.cmd==='CreateTask').length,1);
 assert.match(await request({IvrM4e0:'4'}),/התזכורת הנוספת בוטלה/);
 assert.equal(state.TzintukReminder[1].yemot_sync_status,'disabled');
 reset();creation={ok:false,inconclusive:true,error:'timeout'};
 assert.match(await request({IvrMin1e0:'20'}),/טרם אומת/);
 assert.equal(state.TzintukReminder[1].scheduling_path,'yemot');
 assert.equal(state.TzintukReminder[1].yemot_sync_status,'unknown');
 assert.match(await request({IvrMin2e0:'20'}),/טרם הוכרע/);
 cancellation={ok:false};assert.match(await request({IvrM3e0:'4'}),/טרם אומת/);
 assert.equal(state.TzintukReminder[1].yemot_task_id,null);
 reset(); state.SystemSetting[0].is_enabled=true;
 assert.match(await request({IvrMin1e0:'20'}),/מצב הדמיה פעיל/);
 assert.equal(calls.filter(x=>x.cmd==='CreateTask').length,0);
 reset();state.SystemSetting.push({key:'tzintuk_global_stop',is_enabled:true});
 assert.match(await request({IvrMin1e0:'20'}),/מושבת/);assert.equal(calls.length,0);
 reset();assert.match(await request({IvrMin1e0:'1'}),/אינו בטווח/);
 reset();let minutePrompt=await request({IvrM1e0:'3'});assert.match(minutePrompt,/ובסיום הקש סולמית/);assert.match(minutePrompt,/,no,,1,7/);
 reset();state.TzintukReminder[0].event_start=new Date(Date.now()+20000*60000).toISOString();
 assert.match(await request({IvrMin1e0:'1440'}),/תקבל צינתוק בעוד כ 1440/);assert.equal(calls.filter(x=>x.cmd==='CreateTask').length,1);
 reset();assert.match(await request({IvrMin1e0:'999'}),/הפגישה מתחילה מוקדם מדי/);assert.equal(calls.length,0);
 reset();assert.match(await request({IvrMin1e0:'999999999999999999999999'}),/אינו בטווח/);assert.equal(calls.length,0);
 reset();api=async()=>({ok:true,data:{enteres:[{phone:'0501111111',active:1},{phone:'0502222222',active:1}]}});
 assert.match(await request({IvrMin1e0:'20'}),/לא ניתן לאמת רשימה אישית/);
 assert.equal(calls.filter(x=>x.cmd==='CreateTask').length,0);
 reset();state.TzintukReminder[0].event_description='תיאור '.repeat(120);
 assert.match(await request(),/לביטול תזכורת נוספת/);
 reset();const results=await Promise.all([request({IvrMin1e0:'20'}),request({IvrMin1e0:'20'})]);
 assert.equal(calls.filter(x=>x.cmd==='CreateTask').length,1);
 reset();assert.match(await request({ApiExtension:'7'}),/go_to_folder=\/7\/0501111111/);
 assert.equal(calls.find(x=>x.cmd==='UpdateExtension').data.white_list,'yes');
 assert.equal(calls.find(x=>x.cmd==='UploadTextFile').data.contents,'0501111111\n');
 reset();assert.match(await request({ApiExtension:'7',ApiPhone:'0502222222'}),/להוסיף תחילה/);
 assert.equal(calls.length,0);
 reset();state.TzintukRecipient.push({id:'family',user_id:'owner',phone:'0502222222',calendar_id:'primary',status:'active',phone_verified:true,membership_verified:true,yemot_list:'personal-family'});
 state.TzintukReminder.push({...state.TzintukReminder[0],id:'family-event',recipient_phone:'0502222222',recipient_id:'family',recipient_list:'personal-family'});
 assert.match(await request({ApiPhone:'0502222222',ApiExtension:''}),/ממתינה לך/);
 api=async()=>({ok:true,data:{enteres:[{phone:'0502222222',active:1}]}});
 assert.match(await request({ApiPhone:'0502222222',IvrMin1e0:'20'}),/תקבל צינתוק/);
 assert.equal(calls.find(x=>x.cmd==='CreateTask').data.list,'personal-family');
 assert.equal(state.TzintukReminder.at(-1).recipient_id,'family');
 reset();
 const recipientModule=load(require('path').resolve('base44/shared/tzintukRecipients.ts'));
 state.TzintukRecipient=[{id:'family',user_id:'owner',phone:'0502222222',calendar_id:'primary',status:'active',phone_verified:true,membership_verified:true,yemot_list:'private-list'}];
 api=async()=>({ok:true,data:{enteres:[{phone:'0502222222',active:1}]}});
 const fan=await recipientModule.fanoutRecipients(client.asServiceRole,state.TzintukReminder[0]);
 assert.equal(fan.length,1);assert.equal(fan[0].ok,true);assert.equal(calls.find(x=>x.cmd==='CreateTask').data.list,'private-list');
 assert.equal(state.TzintukReminder[1].parent_reminder_id,'event');
 state.TzintukRecipient[0].status='disabled';calls=[];
 assert.equal((await recipientModule.fanoutRecipients(client.asServiceRole,state.TzintukReminder[0])).length,0);assert.equal(calls.length,0);
 reset();const named=await request();assert.match(named,/IvrM1e0revent,no/);
 assert.match(await request({IvrM1e0rmissing:'3'}),/אינה זמינה עוד/);
 reset();state.TzintukReminder[0].send_at=new Date(Date.now()+60000).toISOString();state.TzintukReminder[0].status='pending';
 assert.doesNotMatch(await request({ApiExtension:''}),/ממתינה לך הודעה/);
 reset();const manage=load(require('path').resolve('base44/functions/manageTzintukRecipients/entry.ts')).default;
 client.auth.me=async()=>({id:'owner'});
 let reply=await manage(new Request('https://test/manage',{method:'POST',body:JSON.stringify({action:'add',phone:'0502222222',label:'משפחה'})}));
 assert.equal(reply.status,200);const invitation=await reply.json();assert.equal(invitation.recipient.status,'invited');assert.equal(invitation.recipient.phone_verified,false);
 client.auth.me=async()=>({id:'other'});
 reply=await manage(new Request('https://test/manage',{method:'POST',body:JSON.stringify({action:'disable',id:invitation.recipient.id})}));assert.equal(reply.status,403);
 client.auth.me=async()=>null;
 reset();
 for(const ct of ['application/x-www-form-urlencoded','text/plain','application/octet-stream','']) {
  const headers=ct?{'content-type':ct}:{};
  const body=new URLSearchParams({token:'test-secret',ApiPhone:'0501111111',ApiExtension:'/'}).toString();
  const response=await handler(new Request('https://test/ivr',{method:'POST',headers,body}));
  const text=await response.text();
  assert.match(text,/ממתינה לך הודעה/);
  const args=text.slice(text.lastIndexOf('=')+1).split(',');
  assert.equal(args.length,15);assert.equal(args[1],'no');assert.equal(args[5],'NO');
  assert.equal(args[8],'');assert.equal(args[9],'1237');assert.equal(args[14],'no');
 }
 reset();state.TzintukReminder[0].event_title='פגישה - בדיקה. חלק שני';
 state.TzintukReminder[0].event_description='פרטים נוספים. בית-כנסת';
 state.TzintukReminder[0].event_location='רחוב א. בניין-ב';
 const speechReply=await request();
 const speech=speechReply.slice('read=t-'.length,speechReply.lastIndexOf('='));
 assert.doesNotMatch(speech,/[.\-]/);assert.match(speech,/חלק שני/);assert.match(speech,/פרטים נוספים/);assert.match(speech,/לביטול תזכורת נוספת/);
 reset();state.TzintukReminder=[];
 const emptyReply=await request();assert.match(emptyReply,/אין התראות ממתינות/);assert.doesNotMatch(emptyReply.slice('id_list_message=t-'.length),/[.\-]/);
 reset();client.auth.me=async()=>({id:'owner',email:'test@example.invalid'});
 const enrollmentHandler=load(require('path').resolve('base44/functions/enrollTzintuk/entry.ts')).default;
 const enrollmentRequest=async action=>enrollmentHandler(new Request('https://test/enroll',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,user_id:'forged'})}));
 state.TzintukSettings[0].phone_verified=false;state.TzintukSettings[0].list_membership_verified=false;state.TzintukSettings[0].service_enabled=false;state.TzintukListAssignment=[];
 let registration=await enrollmentRequest('begin');assert.equal(registration.status,200);
 const issued=await registration.json();assert.match(issued.code,/^\d{8}$/);
 assert.equal(state.TzintukListAssignment[0].user_id,'owner');assert.equal(state.TzintukSettings[0].service_enabled,false);
 assert.notEqual(state.TzintukSettings[0].registration_code_hash,issued.code);
 assert.equal((await enrollmentRequest('verify')).status,400);
 assert.match(await request({ApiExtension:'7'}),/קוד האימות.*ובסיום הקש סולמית/);
 assert.match(await request({ApiExtension:'7',ApiPhone:'0502222222',IvrReg1:issued.code}),/להוסיף תחילה/);
 assert.equal(state.TzintukSettings[0].phone_verified,false);
 assert.match(await request({ApiExtension:'7',IvrReg1:issued.code}),/go_to_folder=\/7\/0501111111/);
 assert.equal(state.TzintukSettings[0].phone_verified,true);assert.equal(state.TzintukSettings[0].registration_code_hash,null);
 registration=await enrollmentRequest('verify');assert.equal(registration.status,200);assert.equal(state.TzintukSettings[0].service_enabled,true);
 const listBefore=state.TzintukListAssignment[0].yemot_list;
 assert.equal((await (await enrollmentRequest('begin')).json()).already_verified,true);assert.equal(state.TzintukListAssignment[0].yemot_list,listBefore);
 reset();client.auth.me=async()=>({id:'owner'});
 state.TzintukSettings[0].phone_verified=false;state.TzintukSettings[0].list_membership_verified=false;
 registration=await enrollmentRequest('begin');const code2=(await registration.json()).code;
 for(let i=1;i<=5;i++)await request({ApiExtension:'7',['IvrReg'+i]:'invalid'});
 await request({ApiExtension:'7',IvrReg6:code2});assert.equal(state.TzintukSettings[0].phone_verified,false);
 client.auth.me=async()=>null;assert.equal((await enrollmentRequest('begin')).status,401);
 reset();assert.equal(await request({ApiExtension:'/',mode:'entry_check'}),'Out');
 assert.equal(await request({ApiExtension:'/',mode:'entry_check',token:'wrong'}),'OK');
 assert.equal(await request({ApiExtension:'/',mode:'entry_check',ApiPhone:'0509999999'}),'OK');
 state.TzintukReminder[0].send_at=new Date(Date.now()+60000).toISOString();state.TzintukReminder[0].status='pending';
 assert.equal(await request({ApiExtension:'/',mode:'entry_check'}),'OK');
 reset();state.TzintukSettings[0].service_enabled=false;assert.equal(await request({ApiExtension:'/',mode:'entry_check'}),'OK');
 reset();state.TzintukRecipient=[{user_id:'owner',phone:'0502222222',calendar_id:'primary',status:'active',phone_verified:true,membership_verified:true}];
 assert.equal(await request({ApiExtension:'/',mode:'entry_check',ApiPhone:'0502222222'}),'OK');
 state.TzintukReminder.push({...state.TzintukReminder[0],id:'family-copy',recipient_phone:'0502222222'});
 assert.equal(await request({ApiExtension:'/',mode:'entry_check',ApiPhone:'0502222222'}),'Out');
 const originalFilter=entities.TzintukSettings.filter;
 const entry=load(require('path').resolve('base44/shared/tzintukEntryCheck.ts')).checkTzintukEntry;
 const previousEntities=client.asServiceRole.entities;
 client.asServiceRole.entities={TzintukSettings:{filter:async()=>{throw new Error('Simulated DB unavailable')}}};
 assert.equal(await (await entry(new Request('https://test/'),{token:'test-secret',ApiPhone:'0501111111'})).text(),'OK');
 client.asServiceRole.entities={TzintukSettings:{filter:()=>new Promise(()=>{})}};
 assert.equal(await (await entry(new Request('https://test/'),{token:'test-secret',ApiPhone:'0501111111'})).text(),'OK');
 client.asServiceRole.entities=previousEntities;
 // Explicit event recipient selection: exercise the actual scheduling handler in memory.
 client.auth.me=async()=>({id:'owner',email:'test@example.invalid'});
 client.asServiceRole.connectors={getCurrentAppUserConnection:async()=>({accessToken:'fake'})};
 const scheduling=load(require('path').resolve('base44/functions/scheduleTzintukReminder/entry.ts')).default;
 const setupSelection=()=>{
   reset();state.TzintukReminder=[];
   state.TzintukRecipient=[{id:'family',user_id:'owner',phone:'0502222222',calendar_id:'primary',status:'active',phone_verified:true,membership_verified:true,yemot_list:'private-list'},
     {id:'foreign',user_id:'other',phone:'0503333333',calendar_id:'primary',status:'active',phone_verified:true,membership_verified:true},
     {id:'unverified',user_id:'owner',phone:'0504444444',calendar_id:'primary',status:'invited'},
     {id:'other-calendar',user_id:'owner',phone:'0505555555',calendar_id:'other',status:'active',phone_verified:true,membership_verified:true}];
   api=async()=>({ok:true,data:{enteres:[{phone:'0502222222',active:1}]}});
 };
 const saveSelection=async ids=>scheduling(new Request('https://test/schedule',{method:'POST',body:JSON.stringify({event:{event_id:'g1',calendar_id:'primary'},minutes_before:30,...(ids===undefined?{}:{recipient_ids:ids})})}));
 setupSelection();
 let optionsResult=await manage(new Request('https://test/manage',{method:'POST',body:JSON.stringify({action:'reminder_options'})}));
 assert.deepEqual((await optionsResult.json()).options.map(x=>x.id),['owner','family']);
 for(const ids of [[],['foreign'],['unverified'],['other-calendar'],['made-up']]) {
   assert.equal((await saveSelection(ids)).status,403);assert.equal(calls.length,0);assert.equal(state.TzintukReminder.length,0);
 }
 assert.equal((await saveSelection(['owner'])).status,200);
 assert.equal(calls.filter(x=>x.cmd==='CreateTask').length,1);assert.equal(calls[0].data.list,'91001');
 setupSelection();assert.equal((await saveSelection(['family'])).status,200);
 assert.equal(state.TzintukReminder[0].owner_selected,false);
 assert.equal(calls.filter(x=>x.cmd==='CreateTask').length,1);assert.equal(calls.at(-1).data.list,'private-list');
 // Grouping record must never appear as the owner's own IVR alert.
 state.TzintukReminder[0].send_at=new Date(Date.now()-60000).toISOString();
 assert.equal(await request({ApiExtension:'/',mode:'entry_check'}),'OK');
 assert.doesNotMatch(await request(),/Selected event/);
 setupSelection();assert.equal((await saveSelection(['owner','family','family'])).status,200);
 assert.equal(calls.filter(x=>x.cmd==='CreateTask').length,2);
 setupSelection();state.SystemSetting[0].is_enabled=true;
 assert.equal((await saveSelection(['family'])).status,200);assert.equal(calls.filter(x=>x.cmd==='CreateTask').length,0);
 setupSelection();await saveSelection(['family']);calls=[];
 await saveSelection(undefined); // old editor retains the selected family member, no primary-phone task
 assert.equal(state.TzintukReminder[0].owner_selected,false);
 assert.equal(calls.filter(x=>x.cmd==='CreateTask' && x.data.list==='91001').length,0);
 setupSelection();await saveSelection(['owner','family']);calls=[];
 assert.equal((await saveSelection(['owner'])).status,200);
 assert.equal(state.TzintukReminder.find(x=>x.recipient_id==='family').status,'cancelled');
 assert.equal(calls.filter(x=>x.cmd==='CreateTask').length,0);
 setupSelection();await saveSelection(['owner','family']);calls=[];
 assert.equal((await saveSelection(['family'])).status,200);
 assert.equal(state.TzintukReminder[0].owner_selected,false);
 assert.equal(state.TzintukReminder[0].yemot_task_id,null);
 assert.ok(calls.some(x=>x.cmd==='RemoveTask'));
 setupSelection();await saveSelection(['owner']);cancellation={ok:false};calls=[];
 assert.equal((await saveSelection(['family'])).status,409);assert.equal(calls.filter(x=>x.cmd==='CreateTask').length,0);
 setupSelection();
 state.TzintukReminder=[
   {id:'pc1',user_id:'owner',calendar_id:'primary',event_id:'c'+'a'.repeat(64),status:'pending',recipient_phone:'0501111111',yemot_task_id:123,yemot_sync_status:'ok'},
   {id:'pc2',user_id:'owner',calendar_id:'primary',event_id:'c'+'a'.repeat(64),status:'pending',recipient_phone:'0502222222',yemot_task_id:124,yemot_sync_status:'ok'},
   {id:'foreign-pc',user_id:'other',event_id:'c'+'a'.repeat(64),status:'pending',yemot_task_id:125}
 ];
 let cancelled4=await scheduling(new Request('https://test/cancel',{method:'POST',body:JSON.stringify({action:'cancel',event:{event_id:'c'+'a'.repeat(64)}})}));
 assert.equal((await cancelled4.json()).cancelled,2);
 assert.equal(calls.filter(x=>x.cmd==='RemoveTask').length,2);
 assert.equal(state.TzintukReminder[2].status,'pending');
 setupSelection();state.TzintukReminder=[{id:'unknown4',user_id:'owner',event_id:'unknown-g',status:'unknown',scheduling_path:'yemot',yemot_sync_status:'unknown'}];
 tasks.findTaskByDescription=async()=>({ok:false,resolved:false});
 cancelled4=await scheduling(new Request('https://test/cancel',{method:'POST',body:JSON.stringify({action:'cancel',event:{event_id:'unknown-g'}})}));
 assert.ok((await cancelled4.json()).warning);assert.equal(state.TzintukReminder[0].yemot_sync_status,'unknown');
 tasks.findTaskByDescription=async()=>({ok:true,taskId:888,resolved:true});
 cancelled4=await scheduling(new Request('https://test/cancel',{method:'POST',body:JSON.stringify({action:'cancel',event:{event_id:'unknown-g'}})}));
 assert.equal((await cancelled4.json()).cancelled,1);assert.equal(state.TzintukReminder[0].yemot_sync_status,'disabled');
 console.log('PASS: phone reminder cancellation across all event recipients, owner isolation and unresolved task reconciliation.');
 console.log('PASS: explicit recipients — primary only, family only, both, duplicate IDs, unauthorized/unverified/calendar rejection, simulation, legacy-edit preservation and IVR isolation.');
 console.log('PASS: native-menu entry check — personal alert, unknown caller, future reminder, disabled service, family isolation, DB failure and timeout.');
 console.log('PASS: self-enrollment without admin, account binding, wrong caller, code consumption, verification gates, five-attempt limit and existing assignment preservation.');
 console.log('PASS: personal greeting, authorization, routing, reading, replay, snooze, duplicate, concurrency, timeout, cancellation, simulation, stop, limits, whitelist, registration and family isolation. All data in memory; no network.');
})().catch(e=>{console.error(e);process.exit(1)});
