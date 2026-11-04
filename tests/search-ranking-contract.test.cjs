const fs = require('node:fs');
const assert = require('node:assert/strict');
const src = fs.readFileSync('base44/functions/smartSearch/entry.ts','utf8');
const agent = fs.readFileSync('base44/functions/agentSearch/entry.ts','utf8');
const page = fs.readFileSync('src/pages/Search.jsx','utf8');
const suggestion = fs.readFileSync('base44/functions/getSearchSuggestions/entry.ts','utf8');
const checks = {
  "intent includes primary_services":src.includes("primary_services"),
  "strong service ranking":src.includes("directServices")&&src.includes("describedServices"),
  "weak text score capped":src.includes("Math.min(weak, 12)"),
  "LLM chooses only evidence-backed business":src.includes("hasDirectEvidence(byId.get(x.id))"),
  "private owner email not returned":!src.includes("owner_email: b.owner_email"),
  "internal history not returned":!src.includes("recipients_history: b.recipients_history"),
  "search page doesn't append loose matches":page.includes("result = smartFiltered;"),
  "agent doesn't append loose matches":!agent.includes("const remaining = searchResults.filter"),
  "autocomplete doesn't call LLM":!suggestion.includes("InvokeLLM"),
  "search requests debounced":page.includes("setDebouncedSearchTerm(searchTerm.trim())") && page.includes("450"),
  "old search results suppressed":page.includes("isWaitingForNewQuery ? null : smartSearchData"),
  "server failure displays clear message":page.includes("החיפוש החכם אינו זמין כרגע"),
  "no unverified local fallback":!page.includes("clientResults.map(r => r.business)"),
  "backend version handshake": src.includes("search_version: 2") && page.includes("res.data?.search_version !== 2"),
  "agent version handshake": agent.includes("searchResponse.data?.search_version !== 2"),
};
for (const [name,ok] of Object.entries(checks)) {assert.ok(ok,name);console.log("PASS",name);}
