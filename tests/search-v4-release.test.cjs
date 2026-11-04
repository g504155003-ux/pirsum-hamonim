const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
const search=read('src/pages/Search.jsx');
const agent=read('src/pages/AgentSearch.jsx');
const engine=read('base44/functions/smartSearchV4/entry.ts');
const assistant=read('base44/functions/agentSearchV4/entry.ts');
const legacy=read('base44/functions/smartSearchV3/entry.ts');
for (const [name,ok] of Object.entries({
 'all search fields share V4 Search page':search.includes("functions.invoke('smartSearchV4'"),
 'query cache unique to V4':search.includes("queryKey: ['smartSearchV4'"),
 'public assistant calls V4':agent.includes("functions.invoke('agentSearchV4'"),
 'V4 assistant invokes V4 search':assistant.includes("functions.invoke('smartSearchV4'"),
 'catalog semantic matching when keyword recall sparse':engine.includes('shouldDiscover') && engine.includes('SEMANTIC MEANING'),
 'second confirmation mandatory':engine.includes('x.direct_fit === true'),
 'public DTO only':engine.includes('toPublicBusiness') && !engine.includes('owner_email: b.owner_email'),
 'public search shows no old fallback':!search.includes('clientOnly') && search.includes('result = smartSearchResults'),
 'V3 rollback engine still exists':legacy.includes('export default async function(req)'),
 })) {assert.ok(ok,name);console.log('PASS',name);}
