import {test} from 'node:test'
import assert from 'node:assert/strict'
import {match,shortlist,allowedOffer} from '../base44/functions/smartSearchV72/offers.js'
const a={name:'המשרד שלי',id:'a',description:'משרד להשכרה כולל אינטרנט סיבים',categories:['חלל עבודה'],locations:['אשדוד']}
const b={name:'חיבור לבית',id:'b',description:'סוכן מכירות אינטרנט סיבים',categories:['אינטרנט סיבים'],locations:['ירושלים'],owner_email:'hidden'}
const c={name:'ריפוד',id:'c',description:'ניקוי וילונות',categories:['ניקוי שטיחים'],locations:['ארצי']}
const d={name:'בית הטקסטיל',id:'d',description:'מכירת וילונות בהתאמה',categories:['וילונות'],locations:['ארצי']}
const rows=[a,b,c,d]
test('amenity is not a provider, cleaning is not retail',()=>{
 assert.ok(!shortlist(rows,'חיבור לסיבים').docs.some(x=>x.item.id==='a'))
 assert.ok(shortlist(rows,'משרד עם סיבים').docs.some(x=>x.item.id==='a'))
 assert.ok(!shortlist(rows,'וילונות חדשים').docs.some(x=>x.item.id==='c'))
 assert.ok(shortlist(rows,'ניקוי וילונות').docs.some(x=>x.item.id==='c'))
 assert.ok(!allowedOffer('סושי פירות','עיצובי פירות','מגשי פירות'))
})
test('exact name does not spend AI credits or return private fields',async()=>{
 const res=await match(rows,b.name,assert.fail,assert.fail)
 assert.equal(res.mode,'name')
 assert.ok(!JSON.stringify(res).includes('hidden'))
})
test('an updated location wins over a previous location',()=>{
 const result=shortlist(rows,'חדר באשדוד — עדכון: רק בירושלים')
 assert.equal(result.city,'ירושלים')
 assert.ok(!result.docs.some(x=>x.item.id==='a'))
})
test('reject invented keys, duplicate businesses, invalid evidence and weak matches',async()=>{
 const m={key:0,fit:98,fact:0,direct:true}
 const r=await match([b],'סיבים עד 90 שקל ביום חמישי',async()=>({matches:[{...m,key:100},{...m,fact:-1},{...m,fit:50},{...m,direct:false},m,m]}),async()=>[])
 assert.deepEqual(r.results.map(x=>x.id),['b'])
 assert.equal(r.results[0].unverified.length,2)
})
test('no matches and infrastructure outages are distinguishable',async()=>{
 const r=await match(rows,'פריט נדיר',async()=>({matches:[]}),async()=>[])
 assert.equal(r.results.length,0)
 await assert.rejects(match(rows,'פריט נדיר',async()=>{throw Error()},async()=>[]))
})
test('supplementary results are eligible, checked again and never trusted by id alone',async()=>{
 const rows=Array.from({length:40},(_,i)=>({...b,id:String(i)}))
 rows.push({...d,id:'extra'})
 let n=0
 const r=await match(rows,'שירות מיוחד',async()=>++n===1?{matches:[]}:{matches:[{key:0,fit:89,fact:0,direct:true}]},async()=>['extra','missing'])
 assert.equal(n,2)
 assert.deepEqual(r.results.map(x=>x.id),['extra'])
})
test('specialty requests do not match generic alternatives',()=>{
 assert.equal(allowedOffer('סושי מפירות','מגשים','מגשי פירות'),false)
 assert.equal(allowedOffer('מענה אנושי','תוכנה','תוכנה לגבייה'),false)
 assert.equal(allowedOffer('תוכנה לניהול משימות','תוכנה','אוטומציה לעסק'),false)
})
test('book cover evidence outranks unrelated graphic design',async()=>{
 const artist={id:'a',name:'גרפיקה',description:'עיצוב גרפי'}
 const covers={id:'b',name:'אות',description:'עיצוב כריכות'}
 const res=await match([artist,covers],'עיצוב עטיפה של ספר',async()=>({matches:[0,1].map(key=>({key,fit:96,fact:0,direct:true}))}),async()=>[])
 assert.equal(res.results[0].id,'b')
})
