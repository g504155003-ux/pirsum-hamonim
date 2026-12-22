import {test} from 'node:test'
import assert from 'node:assert/strict'
import {match} from '../base44/shared/businessSearch.js'
import {coverage,alternate} from '../base44/functions/smartSearchV73/coverage.js'

const rows=['a','b','c','d'].map(id=>({id,name:'סטודיו '+id,categories:['צילום אירועים'],description:'צילום אירועים מקצועי',owner_email:'private'}))
const pick={key:0,fit:95,fact:0,direct:true}
const verify=async()=>({matches:[pick]})
const search=(query,judge=verify,expand=assert.fail,options={})=>match(rows,query,judge,expand,{coverage,...options})
test('exact business skips both providers and omits private data', async()=>{
 const r=await search(rows[0].name,assert.fail)
 assert.equal(r.search_version,73)
 assert.equal(r.mode,'name')
 assert.ok(!r.can_expand&&!JSON.stringify(r).includes('private'))
})
test('broad query returns immediately and marks a gap, precise query stops',async()=>{
 assert.equal((await search('צילום אירועים')).can_expand,true)
 assert.equal((await search('צילום אירועים רק מחר')).can_expand,false)
})
test('no response and ambiguous request are different',async()=>{
 assert.equal((await search('אירוע',async()=>({matches:[],question:'מה צריך?'}))).can_expand,false)
 assert.equal((await search('פריט נדיר',async()=>({matches:[]}))).can_expand,true)
 assert.ok(alternate('פירות',['פירות','מגשים']).includes('מגשים'))
})
test('expand once, exclude previous and unknown IDs, require supporting proof',async()=>{
 let calls=0
 const r=await search('צילום אירועים',async()=>({matches:[pick,pick,{...pick,key:1,fact:999}]}),async()=>{calls++;return ['a','b','b','c','fake']},{more:true,seen:['a']})
 assert.equal(calls,1)
 assert.deepEqual(r.results.map(x=>x.id),['b'])
 assert.ok(!r.can_expand)
})
test('no second judge for already-seen candidates',async()=>{
 const r=await search('צילום אירועים',assert.fail,async()=>['a'],{more:true,seen:['a']})
 assert.deepEqual(r.results,[])
})
test('maintain direct service evidence and prefer explicit holiday rentals',async()=>{
 const {refineOffers}=await import('../base44/functions/smartSearchV73/coverage.js')
 const data=[{id:'a',name:'צימר בגליל',description:'דירת נופש'},{id:'b',name:'אירוח',description:'דירה להשכרה לשבת או לחג'}]
 const r=await match(data,'מחפש דירה לחג',async()=>({matches:[pick,{...pick,key:1,fit:90}]}),assert.fail,{coverage,refineOffers})
 assert.deepEqual(r.results.map(x=>x.id),['b','a'])
 const candidates=[{body:'משרד ניקיון'},{body:'ניקוי שטיחים בבית'}]
 assert.deepEqual(refineOffers('ניקוי שטיח',candidates).docs,[candidates[1]])
 const parcels=[{body:'שליחויות'},{body:'השכרת דירה'}]
 assert.deepEqual(refineOffers('לשלוח חבילה',parcels).docs,[parcels[0]])
})
