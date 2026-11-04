const fs=require('node:fs');
const assert=require('node:assert/strict');
const srcSearch=fs.readFileSync('base44/functions/smartSearchV2/entry.ts','utf8');
const srcAgent=fs.readFileSync('base44/functions/agentSearchV2/entry.ts','utf8');
const route=fs.readFileSync('src/pages/AdminSearchLab.jsx','utf8');
const beforeSearch=fs.readFileSync('base44/functions/smartSearch/entry.ts','utf8');
const beforeAgent=fs.readFileSync('base44/functions/agentSearch/entry.ts','utf8');
let mainChecks=0;
for(let [name,src] of [['search',srcSearch],['agent',srcAgent]]){
 assert.ok(src.includes('base44.auth.me().catch(() => null)'),name+' must check authentication');
 assert.ok(src.includes("currentUser.role !== 'admin'"),name+' requires admin role');
 assert.ok(src.indexOf('currentUser.role') < src.indexOf('asServiceRole.'),name+' access check before service role');
 console.log('PASS admin gate before data access: '+name);
 mainChecks++;
}
assert.ok(srcAgent.includes("functions.invoke('smartSearchV2'"),'V2 agent uses V2 engine');
assert.ok(!srcAgent.includes("functions.invoke('smartSearch',"),'V2 agent never uses old engine');
console.log('PASS V2 is internally isolated');mainChecks++;
assert.ok(route.includes('user?.role === \'admin\''),'frontend admin gate');
assert.ok(route.includes("functions.invoke('smartSearchV2'") && route.includes("functions.invoke('agentSearchV2'"));
console.log('PASS admin-only lab uses only isolated V2');mainChecks++;
assert.ok(!beforeSearch.includes('search_version: 2'),'original search not overwritten');
assert.ok(!beforeAgent.includes("functions.invoke('smartSearchV2'"),'original agent not changed');
console.log('PASS existing public functions unchanged');mainChecks++;
console.log('ACCESS_AND_ISOLATION_CHECKS',mainChecks);
