# Search upgrade QA — isolated branch

Branch: `search-ai-quality-upgrade` (`6ae8f7d5be9910a1a04eb5de`)
App: `68bc9c6dd094981d49282e0d`
Status: NOT APPROVED FOR PRODUCTION. No merge or deployment to main.

## Verified
- Built-in Base44 `InvokeLLM` only; no external OpenAI API integration.
- Server ranking unit tests with fake LLM responses: 4 scenarios (service, city constraint, excluded service, mortgage).
- Assistant unit tests: updated conversation context, approved IDs, single-message efficiency.
- Static and regression tests: 15 assertions (version handshake, avoiding stale results, API field privacy, no weak client fallback).
- Browser tests with controlled server responses: new schema renders a relevant business; old schema is rejected; new empty results show an accurate no-match message.
- Browser assistant test with controlled server response: mode selection performs zero calls, submitting query performs one call, and chosen business card appears.
- Frontend build: passed.

## Outstanding blocker — Base44 preview function routing
- Function code saved using the branch-aware `POST /api/apps/{app_id}/coding/write?branch_id=...` interface for `smartSearch` and `agentSearch`.
- Branch source `smartSearch` emits `search_version: 2` and returns a restricted public-facing business object.
- A browser POST to `https://preview-sandbox--.../api/apps/{app_id}/functions/smartSearch`, while visiting the branch preview, still returns 75 fields per business and no `search_version`. This is the old response.
- Calls made with `Base44-Functions-Version` set to branch ID, branch name or latest branch git hash likewise returned old schema. These strings were only diagnostic candidates; not a validated function-version token.
- Thus browser results cannot establish a live quality result for new server functions. Do not merge solely to test this without explicit user approval.
- The UI is fail-closed on server contract version mismatch, so legacy responses are never silently presented as AI-confirmed results.

## Remaining before a release recommendation
1. Obtain a true branch-function routing/version mechanism from Base44, or a safe independent preview that executes the updated backend.
2. Verify new `smartSearch` and `agentSearch` return the versioned schema in a live browser.
3. Run a real Base44 LLM quality benchmark over 30+ representative business requests with expected eligible catalog matches, hard negatives, cities and rewritten follow-ups.
4. Review response time and Base44 credits with live calls; verify all three search inputs and mobile behavior.
5. Perform a safe staged index-backfill only against isolated test data; no active business-record updates without further review.
6. Request separate user approval for main merge and publishing.
