import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compareOrDiscuss,serviceWithin,refine,shouldGuide,isRefinement} from '../src/components/service-finder/searchContext.js'

test('a selected service keeps location, budget and urgency',()=>{
 const text='יש לנו בר מצווה בירושלים ביום חמישי עד 1500 שקל'
 assert.equal(serviceWithin(text,'צלם'),text+' — השירות המבוקש כעת: צלם')
 assert.equal(serviceWithin('','צלם'),'צלם')
})
test('known situations must not swallow specific requests',()=>{
 for(const query of ['מתכוננים לפסח ומחפשים ניקיון','יש לנו חתונה וצריך מגשי פירות','אנחנו משפצים וצריכים חשמלאי בבני ברק','יש לנו בר מצווה בירושלים וצריך צלם עד 1500 שקל'])assert.equal(shouldGuide({},query),false)
 assert.equal(shouldGuide({},'אנחנו מחתנים בן בקרוב'),true)
})
test('refinements retain context. Unrelated requests start fresh',()=>{
 let q='חדר לפגישה'
 for(const text of ['רק בבני ברק','עד 1500 שקל','רק עם משלוח','ומה בירושלים?']){
   assert.ok(isRefinement(text),text)
   q=refine(q,text)
 }
 for(const s of ['חדר לפגישה','בני ברק','1500','משלוח','ירושלים'])assert.ok(q.includes(s))
 assert.equal(refine(q,'מחפש פסנתר'),'מחפש פסנתר')
})
test('comparisons, contact and actions stay conversational',()=>{
 for(const q of ['מי מהם הכי זול','מה המחיר','שלח לי למייל','תן לי עוד שלושה','תשווה ביניהם'])assert.ok(compareOrDiscuss(q))
 assert.equal(compareOrDiscuss('מגשי פירות לאירוע'),false)
})