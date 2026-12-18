import {test} from 'node:test'
import assert from 'node:assert/strict'
import {search,focusOf} from '../base44/functions/smartSearchV8/engine.js'
const vendor={name:'סטודיו דוגמה',id:'v',description:'שיעורים פרטיים בציור',locations:['ירושלים'],owner_email:'hidden'}
const match={key:0,fact:1,relation:'offer',complete:true,fit:94}
const answer=(matches)=>async()=>({matches,action:'ללמוד',object:'ציור',question:''})
test('reject wrong roles, unsupported actions and fabricated evidence',async()=>{
 const result=await search([vendor],'ללמוד ציור',answer([{...match,relation:'use'},{...match,relation:'related'},{...match,key:2},{...match,fact:54},{...match,fit:75},{...match,complete:false}]),assert.fail)
 assert.deepEqual(result.results,[])
 assert.equal(result.can_expand,true)
})
test('ground reason, deduplicate and strip private fields',async()=>{
 const r=await search([vendor],'לימוד ציור בירושלים מחר',answer([match,match]),assert.fail)
 assert.equal(r.results.length,1)
 assert.equal(r.results[0].match_reason,vendor.description)
 assert.ok(r.results[0].unverified.length)
 assert.ok(!JSON.stringify(r).includes('hidden'))
})
test('exact name avoids LLM and recovery',async()=>{
 const r=await search([vendor],vendor.name,assert.fail,assert.fail)
 assert.equal(r.search_version,8)
 assert.equal(r.mode,'name')
})
test('keep full text for validation but retrieve by corrected goal',async()=>{
 const q='לא מכירה אלא קורס ציור'
 assert.equal(focusOf(q),'קורס ציור')
 assert.equal(focusOf('הזמנת שירות ולא מכשיר'),'הזמנת שירות')
 assert.equal(focusOf('לא יותר מ־200 שקל'),'לא יותר מ־200 שקל')
 const found=await search([vendor],q,async({prompt})=>{
   assert.ok(prompt.includes(q))
   return answer([match])()
 },assert.fail)
 assert.equal(found.results.length,1)
})
test('keep location across chosen service, reject unrelated local vendor',async()=>{
 const r=await search([vendor],'מפגש בחיפה — השירות המבוקש כעת: שיעור ציור',assert.fail,assert.fail)
 assert.deepEqual(r.results,[])
})
test('do not expand a genuinely ambiguous request',async()=>{
 const r=await search([vendor],'עזרה',async()=>({matches:[],action:'',object:'',question:'איזה שירות דרוש?'}),assert.fail)
 assert.equal(r.mode,'clarify')
 assert.equal(r.can_expand,false)
})
test('a supplemental candidate must pass the same verifier and be new',async()=>{
 const v={...vendor,id:'w'}
 const r=await search([vendor,v],'שיעורי ציור',answer([match]),async()=>['v','w','unlisted'],{more:true,seen:['v']})
 assert.deepEqual(r.results.map(x=>x.id),['w'])
 assert.ok(!r.can_expand)
})
test('composite category is insufficient alone',async()=>{
 const item={...vendor,description:'',categories:['ספרים, משחקים, יצירה']}
 const r=await search([item],'חנות יצירה',answer([match]),assert.fail)
 assert.deepEqual(r.results,[])
})
test('provider failure is not an empty directory',async()=>{
 await assert.rejects(search([vendor],'ציור',async()=>({error:'offline'}),assert.fail))
})
