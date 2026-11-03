const fs=require('node:fs');
const assert=require('node:assert/strict');
const source=fs.readFileSync('base44/functions/smartSearch/entry.ts','utf8')
 .replace(/^import .*;\s*$/gm,'')
 .replace('export default async function(req)', 'async function search(req)');
const day=(d,n)=>new Date(new Date(d).getTime()+n*86400000);
const now=day(Date.now(),45).toISOString();
const businesses=[
{id:'book',name:'כתר עימוד ספרים',description:'עימוד ועיצוב ספרי קודש',categories:['עימוד ספרים'],locations:['ירושלים'],is_active:true,publishing_end_date:now},
{id:'printing',name:'דפוס העיר',description:'הדפסה ודפוס ספרים',categories:['דפוס','הדפסה'],locations:['ירושלים'],is_active:true,publishing_end_date:now},
{id:'book-other-city',name:'עימוד מודיעין',description:'עימוד ספרים',categories:['עימוד ספרים'],locations:['מודיעין עילית'],is_active:true,publishing_end_date:now},
{id:'graphics',name:'לוגו ועיצוב',description:'מיתוג וגרפיקה מקצועית',categories:['עיצוב לוגו'],locations:['ירושלים'],is_active:true,publishing_end_date:now},
{id:'mortgage',name:'משכנתה מהירה',description:'ייעוץ משכנתאות',categories:['משכנתאות'],locations:['כל הארץ'],is_active:true,publishing_end_date:now},
{id:'expired',name:'עימוד פג תוקף',description:'עימוד ספרים',categories:['עימוד ספרים'],locations:['ירושלים'],is_active:true,publishing_end_date:'2020-01-01T00:00:00Z'}
];
let activeQuery='';
let intent=()=>({primary_services:['עימוד ספרים'],keywords:['עימוד'],required_location:'',excluded_services:[]});
function mock(){
 const service={entities:{
 Business:{filter:async()=>businesses},BusinessSearchIndex:{filter:async()=>[]},
 Recommendation:{filter:async()=>[]},BusinessSeoPage:{filter:async()=>[]},CategoryCityPage:{filter:async()=>[]}},
 integrations:{Core:{InvokeLLM:async({prompt})=>{
 if(prompt.includes('Candidates:')){
   const raw=prompt.slice(prompt.indexOf("Candidates: ")+12);
   const data=JSON.parse(raw.slice(0,raw.indexOf(String.fromCharCode(10)+"CRITICAL")));return {matches:data.map(x=>({id:x.id,relevance:88,reason:'direct service'}))};
 }
 return intent(activeQuery);
 }}}};
 return {asServiceRole:service}
}
const fn=new Function('createClientFromRequest','differenceInDays','addDays',source+';return search')(
 ()=>mock(),(a,b)=>Math.trunc((new Date(a)-new Date(b))/86400000),day
);
(async()=>{
 const tests=[
 {q:'אני צריך עימוד ספרי קודש',intent:{primary_services:['עימוד ספרים'],keywords:['עימוד'],required_location:'',excluded_services:[]},names:['כתר עימוד ספרים','עימוד מודיעין']},
 {q:'אני מחפש עימוד ספרים רק בירושלים',intent:{primary_services:['עימוד ספרים'],keywords:['עימוד'],required_location:'ירושלים',excluded_services:[]},names:['כתר עימוד ספרים']},
 {q:'אני צריך עימוד ספרים בירושלים לא דפוס',intent:{primary_services:['עימוד ספרים'],keywords:['עימוד'],required_location:'ירושלים',excluded_services:['דפוס','הדפסה']},names:['כתר עימוד ספרים']},
 {q:'רוצה יועץ משכנתאות',intent:{primary_services:['משכנתאות'],keywords:['משכנתאות'],required_location:'',excluded_services:[]},names:['משכנתה מהירה']},
 ];
 for (const t of tests){
  activeQuery=t.q;intent=()=>t.intent;
  const result=await fn({json:async()=>({query:t.q})});assert.equal(result.status,200);
  const body=await result.json();assert.deepEqual(body.results.map(x=>x.name),t.names);
  assert.ok(body.results.every(x=>!('owner_email'in x)&&!('recipients_history'in x)&&!('payment_status'in x)));
  console.log('PASS',t.q,body.results.map(x=>x.name).join(','));
 }
 console.log('PASS 4 synthetic end-to-end backend cases');
})().catch(e=>{console.error(e);process.exitCode=1});
