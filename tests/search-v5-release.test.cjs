const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = p => fs.readFileSync(p,'utf8');
const search=read('src/pages/Search.jsx');
const agentPage=read('src/pages/AgentSearch.jsx');
const agent=read('base44/functions/agentSearchV5/entry.ts');
const engine=read('base44/functions/smartSearchV5/entry.ts');
const card=read('src/components/agent/BusinessCard.jsx');
const cases={
    'three search bars share V5 search page': search.includes("functions.invoke('smartSearchV5'"),
    'V5 has new cache key': search.includes("queryKey: ['smartSearchV5'"),
    'assistant uses V5': agentPage.includes("functions.invoke('agentSearchV5'"),
    'assistant backend calls same V5': agent.includes("functions.invoke('smartSearchV5'"),
    'assistant promotion notice is from verified returned results': agent.includes('relatedBusinesses.filter(b => b.active_promotion)'),
    'promo badge and click-through':card.includes('מבצע או הודעה מיוחדת בתוקף')&&card.includes('href={offerUrl}'),
    'promotion expiry checked by server': engine.includes('expiryMs <= Date.now()'),
    'hidden promos are excluded': engine.includes('business?.temporary_image_hidden === true'),
    'generic exact-name matching': engine.includes('const namedBusinesses = activeBusinesses.filter'),
    'semantic catalogue discovery present':engine.includes('shouldDiscover')&&engine.includes('SEMANTIC MEANING'),
    'ranked relevance required':engine.includes('x.direct_fit === true'),
    'public result does not return owner email':!engine.includes('owner_email: b.owner_email'),
    'V4 rollback remains intact':read('base44/functions/smartSearchV4/entry.ts').includes('export default async function(req)')
};
for(const [name,ok] of Object.entries(cases)){assert.ok(ok,name);console.log('PASS',name)}
console.log('REGRESSION_TESTS_PASSED',Object.keys(cases).length);
