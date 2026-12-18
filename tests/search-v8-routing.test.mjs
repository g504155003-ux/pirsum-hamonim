import {test} from 'node:test'
import assert from 'node:assert/strict'
import {isServiceRequest,shouldGuide} from '../src/components/service-finder/searchContext.js'
test('a new request after a previous result is distinct from a follow-up',()=>{
 for(const q of ['איפה אפשר למצוא שיעור','מי משכיר ציוד','אני מבקש ייעוץ','היכן ניתן לרכוש ציוד'])assert.equal(isServiceRequest(q),true)
 for(const q of ['איפה אפשר למצוא אותו?','מה הכתובת שלו','מי מהם מומלץ'])assert.equal(isServiceRequest(q),false)
})
test('a clear request bypasses guided suggestions even for an unfamiliar service',()=>{
 assert.equal(shouldGuide({},'מתכננים אירוע ואני מבקש ליווי'),false)
 assert.equal(shouldGuide({},'מתכננים אירוע'),true)
})
