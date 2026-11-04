const assert = require('node:assert/strict');
const fs = require('node:fs');
const src = fs.readFileSync('base44/functions/smartSearchV4/entry.ts','utf8')
  .replace(/^import .*;\\s*$/gm,'').replace('export default async function(req)', 'async function search(req)');
const future = new Date(Date.now() + 86400000 * 45).toISOString();
const businesses = [
 {id:'office',name:'חלל עבודה להשכרה',description:'משרד שקט להשכרה לפי שעות',categories:['משרדים להשכרה'],is_active:true,publishing_end_date:future},
 {id:'clinic',name:'קליניקה להשכרה',description:'חדר טיפולים פרטי להשכרה לשיחות',categories:['קליניקות להשכרה'],is_active:true,publishing_end_date:future},
 {id:'photo',name:'סטודיו לצילום',description:'השכרת סטודיו לצילומי מקצועיים',categories:['צילום אירועים'],is_active:true,publishing_end_date:future},
 {id:'not-active',name:'חדר ישיבות',description:'חדר ישיבות להשכרה',categories:['חדרים להשכרה'],is_active:true,publishing_end_date:'2020-01-01'}
];
const calls={intent:0,catalogue:0,final:0};
const sdk={asServiceRole:{entities:{
 Business:{filter:async()=>businesses},
 BusinessSearchIndex:{filter:async()=>[]}, Recommendation:{filter:async()=>[]},
 BusinessSeoPage:{filter:async()=>[]}, CategoryCityPage:{filter:async()=>[]}
},integrations:{Core:{InvokeLLM:async({prompt})=>{
 if(prompt.includes('You analyze a Hebrew')){calls.intent++;return {primary_services:['חדר פגישות'],keywords:['מקום למפגש'],required_location:'',excluded_services:[]};}
 if(prompt.includes('SEMANTIC MEANING')){calls.catalogue++;return {matches:[
  {id:'office',confidence:95,reason:'משרד להשכרה לפי שעות'},
  {id:'clinic',confidence:91,reason:'חדר פרטי להשכרה'},
  {id:'photo',confidence:90,reason:'סטודיו להשכרה'},
  {id:'not-active',confidence:99,reason:'חדר ישיבות'}
 ]};}
 if(prompt.includes('Evaluate REAL relevance')) {
  calls.final++;
  const t=prompt.match(/Candidates: (\\[.*?\\])\\nCRITICAL:/s);
  const arr=JSON.parse(t[1]);
  return {matches:arr.map(b=>({id:b.id,relevance:95,
    direct_fit:b.id!=='photo',reason:b.name}))};
 }
 throw Error('Unexpected model prompt');
}}}}};
const run=new Function('createClientFromRequest','differenceInDays','addDays',src+';return search;')(
 ()=>sdk,
 (a,b)=>Math.trunc((new Date(a).getTime()-new Date(b).getTime())/86400000),
 (a,n)=>new Date(new Date(a).getTime()+n*86400000)
);
(async()=>{
 const r=await run({json:async()=>({query:'אני מחפש מקום לפגישה גם בעלות'})});
 assert.equal(r.status,200);
 const body=await r.json();
 assert.deepEqual(new Set(body.results.map(b=>b.id)),new Set(['office','clinic']));
 assert.equal(calls.intent,1);assert.equal(calls.catalogue,1);assert.equal(calls.final,1);
 assert.ok(body.results.every(x=>!('created_by' in x) && !('owner_email' in x)));
 console.log('PASS semantic catalogue recall: office and clinic included, photo studio excluded, expired removed');
 console.log('PASS strict final relevance filter and public response allowlist');
})().catch(e=>{console.error(e);process.exitCode=1});
