# Price comparison repair — 2026-11-09

## Recovery
Pre-change Base44 checkpoint: 6af21bd4ae91da2910e99bfa
Pre-change commit: 8b0a3cfa4db4107610ffdfa3f999ac4653f6739f

## Implemented
- Group search results by chain, subchain, actual price, unit price and all known promotion terms. Never share a price or promotion across differing offers.
- Preserve branch name/subchain when opening branch modal from results.
- Search and promotion request failures release loading indicators and show an error.
- Autocomplete ignores in-flight responses after query/filter changes.
- Independent Shufersal discovery library: recognize the observed filename format, keep signed URLs transient, choose latest full files independently per branch and type, skip only completed file names.
- Five grouping regression tests and seven discovery tests.

## Validation
12 Node tests passed. Vite build passed again after the final autocomplete change. Browser verification and public deployment remain pending.
Portal root responded HTTP 200 with Price files dated 2026-11-09. Follow-up requests to category pages 2/3/4/5 and a second root request timed out. No XML download or ingestion was validated. The category mapping must be verified live before use.
Discovery tests are synthetic, using the filename structure observed in the live portal. They do not demonstrate complete portal pagination or XML ingestion.

## Not activated
No public deployment in this change. No old workflows enabled. No database rows changed.
No PostgreSQL instance, importer, API, or GitHub scheduled import has been provisioned.
Discovery helpers are not an operational importer.

## Next dependency and acceptance gates
Connect a database/hosting provider (Supabase suggested). Never place database passwords or service-role keys in source or public browser config.
1. Provision isolated PostgreSQL schema with branch-scoped prices, promotion conditions, source timestamps, successful-file ledger and run status.
2. Verify full XML and promotion schema on real files, source pagination, branch IDs, amounts, quantities and membership conditions.
3. Implement transactional replacement per branch; failed or truncated files must leave existing data intact. Handle empty valid promo snapshots explicitly.
4. Test initial full import, same-file no-op, changed-file import, rollback and freshness reporting on a small branch sample.
5. Implement paginated API and promotion consolidation before UI pagination. Do not raise the current 300 limit as a substitute for proper pagination.
6. Validate UI against API, then publish a reviewed checkpoint. Add scheduled imports only after these gates.
7. Add further networks through adapters only after Shufersal succeeds.

Existing limits (including 300 promotion records, legacy scans, and historical prices) remain until external pipeline is connected.
