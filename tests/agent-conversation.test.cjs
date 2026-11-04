const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('base44/functions/agentSearch/entry.ts','utf8').replace(/^import .*;\s*$/gm,'');
let handler;let calls=[];
const business={id:'active1',name:'בית העסק לשירות המבוקש',description:'עימוד ספרים',categories:['עימוד ספרים'],locations:['ירושלים'],phone_numbers:[]};
const mock={functions:{invoke:async(name,data)=>{
 assert.equal(name,'smartSearch');calls.push({kind:'search',query:data.query});return {data:{results:[business],search_version:2}};
}},asServiceRole:{integrations:{Core:{InvokeLLM:async({prompt})=>{
 if(prompt.includes('normalize a Hebrew business-directory')) {
  calls.push({kind:'resolve',prompt});
  return {search_query:'אני מחפש עימוד ספרים רק בירושלים, לא בית דפוס',clarification_needed:false,clarification_question:''};
 }
 calls.push({kind:'reply'});
 return {content:'נמצא עסק שמתמחה בעימוד ספרים בירושלים',should_show_results:true,recommended_business_ids:['active1','unknown-id'],follow_up_suggestions:[]};
}}}}};
new Function('Deno','createClientFromRequest',source)({serve:fn=>handler=fn},()=>mock);
(async()=>{
 const r=await handler({json:async()=>({mode:'search',messages:[
  {role:'assistant',content:'שלום'}, {role:'user',content:'אני מחפש עימוד ספרים'},
  {role:'assistant',content:'באיזה אזור?'},{role:'user',content:'רק בירושלים, לא בית דפוס'}
 ]})});
 assert.equal(r.status,200);let d=await r.json();
 assert.equal(calls.find(x=>x.kind==='search').query,'אני מחפש עימוד ספרים רק בירושלים, לא בית דפוס');
 assert.deepEqual(d.related_businesses.map(x=>x.id),['active1']);
 assert.equal(d.resolved_query,'אני מחפש עימוד ספרים רק בירושלים, לא בית דפוס');
 console.log('PASS assistant resolves follow-up constraints; passes one query; rejects unknown IDs');
 calls.length = 0;
 const one = await handler({json:async()=>({mode:'search',messages:[
  {role:'assistant',content:'שלום'},
  {role:'user',content:'אני מחפש עימוד ספרים'}
 ]})});
 assert.equal(one.status,200);
 const single = await one.json();
 assert.equal(calls.filter(x=>x.kind === 'resolve').length, 0,
  'Single direct search must not make an unnecessary intent-normalization LLM call');
 assert.equal(calls.find(x=>x.kind === 'search').query, 'אני מחפש עימוד ספרים');
 assert.deepEqual(single.related_businesses.map(x=>x.id), ['active1']);
 console.log('PASS single user request avoids extra AI call');
})();
