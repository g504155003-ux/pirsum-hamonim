import test from 'node:test'
import assert from 'node:assert/strict'
import {buildIndex, search, retrieve} from '../base44/functions/smartSearchV7/ranking.js'
const docs=[
 {id:'1',name:'מרכז המנגינה',categories:['תיקון פסנתרים'],locations:['חיפה'],owner_email:'private@example.test'},
 {id:'2',name:'סטודיו מיתר',categories:['כיוון פסנתרים'],locations:['ירושלים']},
 {id:'3',name:'בית הדפוס',categories:['הדפסת ספרים'],locations:['ירושלים']},
 {id:'4',name:'הקליניקה',categories:['קליניקה להשכרה לפי שעה'],locations:['בני ברק']}
]
const index=buildIndex(docs)
test('exact name is local, returns public fields only',async()=>{
 const r=await search(index,'מרכז המנגינה',()=>assert.fail())
 assert.equal(r.mode,'name')
 assert.equal(r.results.length,1)
 assert.ok(!JSON.stringify(r).includes('private'))
})
test('implicit intent combined with a geographic constraint',()=>{
 assert.deepEqual(retrieve(index,'משהו בפסנתר מזייף בחיפה').items.map(x=>x.d.id),['1'])
 assert.equal(retrieve(index,'חדר לפגישה בבני ברק').items[0].d.id,'4')
})
test('ignore unknown, duplicate and unsubstantiated matches',async()=>{
 const hit={key:0,evidence:'תיקון פסנתרים',confidence:96}
 const r=await search(index,'פסנתר בחיפה עד 300 שח',async()=>({matches:[hit,hit,{...hit,key:100},{...hit,key:1,evidence:'לא קיים'}]}))
 assert.deepEqual(r.results.map(x=>x.id),['1'])
 assert.ok(r.results[0].unverified.length)
})
test('empty is distinct from service failure',async()=>{
 const r=await search(index,'חיפוש לא מוכר',async()=>({matches:[]}))
 assert.deepEqual(r.results,[])
 await assert.rejects(()=>search(index,'חיפוש לא מוכר',async()=>{throw Error()}))
})
test('unavailable model never silently certifies results',async()=>{
 const r=await search(index,'תיקון פסנתרים',async()=>{throw Error()})
 assert.equal(r.partial,true)
 assert.equal(r.results[0].relevance,null)
})
