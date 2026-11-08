const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict'),path=require('path');
let requests=[];
const tokenClient={auth:{me:async()=>({id:'owner'})},asServiceRole:{connectors:{getCurrentAppUserConnection:async()=>({accessToken:'test'})}}};
const load=file=>{
 const m={exports:{}};
 const requireMock=id=>id.startsWith('npm:')?{createClientFromRequest:()=>tokenClient}:load(path.resolve(path.dirname(file),id));
 const fakeFetch=async(url,opts)=>{
  requests.push({url,opts});
  if(url.includes('maxResults=1'))return Response.json({defaultReminders:[{method:'popup',minutes:10}]});
  return Response.json({id:'event1',summary:'test',start:{dateTime:'2028-01-01T10:00:00Z'},end:{dateTime:'2028-01-01T11:00:00Z'}});
 };
 const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext('(function(require,module,exports){'+code+'})',{fetch:fakeFetch,Response,Request,AbortSignal,Date,console})(requireMock,m,m.exports);return m.exports;
};
(async()=>{
 const helper=load(path.resolve('base44/shared/googleEmailReminder.ts'));
 for(const n of [-1,40321,2.5,'10'])assert.throws(()=>helper.validateGoogleEmailMinutes(n));
 assert.equal(helper.validateGoogleEmailMinutes(0),0);assert.equal(helper.validateGoogleEmailMinutes(null),null);
 const merged=helper.mergeGoogleEmailReminder([{method:'popup',minutes:10},{method:'email',minutes:30}],30);
 assert.equal(merged.overrides.length,2);assert.equal(merged.useDefault,false);
 const create=load(path.resolve('base44/functions/createGoogleCalendarEvent/entry.ts')).default;
 const call=body=>create(new Request('https://test/create',{method:'POST',body:JSON.stringify({title:'test',start:'2028-01-01T10:00:00Z',end:'2028-01-01T11:00:00Z',...body})}));
 assert.equal((await call({google_email_minutes:30})).status,200);
 let payload=JSON.parse(requests.at(-1).opts.body);
 assert.equal(payload.reminders.overrides.length,2);assert.equal(payload.reminders.overrides[1].method,'email');assert.equal(payload.reminders.overrides[1].minutes,30);
 requests=[];await call({google_email_minutes:null});payload=JSON.parse(requests.at(-1).opts.body);
 assert.equal(payload.reminders,undefined);assert.equal(requests.length,1);
 requests=[];assert.equal((await call({google_email_minutes:-1})).status,400);assert.equal(requests.length,0);
 console.log('PASS: Google email validation, preserved popup defaults, deduplication, explicit email payload and unchanged default behavior. No network.');
})().catch(e=>{console.error(e);process.exit(1)});
