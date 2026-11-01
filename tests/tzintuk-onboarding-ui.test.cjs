const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
function render(overrides,props={}) {
 let index=0;
 const react={...React,useEffect:()=>{},useState:initial=>[index in overrides?overrides[index++]:((index++),initial),()=>{}]};
 const component=({children,...props})=>React.createElement('div',{'data-name':props['aria-label']},children);
 const req=id=>id==='react'?{__esModule:true,default:react,...react}:id==='@/api/base44Client'?{base44:{}}:id==='@/lib/tzintukLabels'?{REMINDER_MINUTES:[5,30],TZINTUK_NOTICE:'notice'}:new Proxy({__esModule:true,default:component},{get:(o,k)=>o[k]??component});
 const code=ts.transpileModule(fs.readFileSync('src/pages/TzintukSettings.jsx','utf8'),{compilerOptions:{jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const module={exports:{}};vm.runInNewContext('(function(require,module,exports){'+code+'\n})',{console})(req,module,module.exports);
 return renderToStaticMarkup(module.exports.default(props));
}
// State order: loading, authenticated, phone, defaults, enabled, quiet start/end,
// saving, message, error, code, verified, saved phone, editing, requested, userId.
let html=render({0:false,1:true});
assert.match(html,/שמור והמשך/);assert.doesNotMatch(html,/קבלת קוד אימות|בדיקת הרשמה והפעלה|זמן התראה ברירת מחדל|שעות שקט אישיות/);
html=render({0:false,1:true,2:'0501111111',12:'0501111111'});
assert.match(html,/קבלת קוד אימות/);assert.doesNotMatch(html,/בדיקת הרשמה והפעלה|זמן התראה ברירת מחדל/);
html=render({0:false,1:true,2:'0501111111',10:'12345678',12:'0501111111',14:true});
assert.match(html,/12345678/);assert.match(html,/בדיקת הרשמה והפעלה/);assert.match(html,/083132324/);assert.doesNotMatch(html,/זמן התראה ברירת מחדל/);
html=render({0:false,1:true,2:'0501111111',11:true,12:'0501111111'});
assert.match(html,/זמן התראה ברירת מחדל/);assert.doesNotMatch(html,/קבלת קוד אימות|בדיקת הרשמה והפעלה/);
html=render({0:false,1:true,12:'0501111111',13:true});assert.match(html,/שמור והמשך/);
console.log('PASS: phone-only, saved phone, code, verified settings and phone correction UI states. No API calls.');
