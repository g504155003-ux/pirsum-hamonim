const fs = require('node:fs');
const assert = require('node:assert/strict');
const read = f => fs.readFileSync(f, 'utf8');
const engine = read('base44/functions/smartSearchV3/entry.ts');
const agent = read('base44/functions/agentSearchV3/entry.ts');
const page = read('src/pages/Search.jsx');
const publicAgent = read('src/pages/AgentSearch.jsx');
const header = read('src/components/layout/HeaderSearch.jsx');
const hero = read('src/components/home/HeroSection.jsx');
const home = read('src/components/home/HomeSearchBar.jsx');
const checks = {
  'fruit spelling normalized': engine.includes('normalizeServiceText') && engine.includes('מגשי פרות'),
  'fruit services expanded': engine.includes("'עיצובי פירות'") && engine.includes("'מגשי פירות'"),
  'mediation variants expanded': engine.includes("'מגשר גירושין'") && engine.includes("'גישור בגירושין'"),
  'V3 has public response allowlist': engine.includes('toPublicBusiness') && !engine.includes('owner_email: b.owner_email'),
  'V3 response versioned': engine.includes('search_version: 2'),
  'search page uses only V3 results': page.includes("functions.invoke('smartSearchV3'") &&
    page.includes('result = smartSearchResults;') && !page.includes('clientOnly'),
  'search page preserves relevance ranking': page.includes('searchTerm.trim().length >= 2 ? result : sortBusinessesImagesFirst(result)'),
  'public assistant calls V3': publicAgent.includes("functions.invoke('agentSearchV3'"),
  'V3 assistant calls V3 search': agent.includes("functions.invoke('smartSearchV3'"),
  'V3 assistant shows remaining verified businesses': agent.includes('relatedBusinesses.push(...searchResults.filter'),
  'header links to search': header.includes('createPageUrl("Search")'),
  'hero links to search': hero.includes('createPageUrl("Search")'),
  'home bar links to search': home.includes('createPageUrl("Search")'),
};
for (const [label, ok] of Object.entries(checks)) {
  assert.ok(ok,label);
  console.log('PASS',label);
}
console.log('CHECKS_PASSED',Object.keys(checks).length);
