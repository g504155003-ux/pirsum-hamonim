# Price comparison repair — updated 2026-11-10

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
Live portal category labels verified: 2=PricesFull and 4=PromosFull. Sending the root session cookies, Referer and X-Requested-With succeeded for a full price file. Network timeouts remain intermittent. A complete price snapshot for branch 012/subchain 015 was downloaded, strictly parsed and imported into Supabase; the complete promotion snapshot was also downloaded, parsed and imported (684 promotions).
Discovery tests are synthetic, using the filename structure observed in the live portal. They do not demonstrate complete portal pagination or XML ingestion.

## Not activated
No public website deployment. Old Base44 workflows remain disabled. Daily database imports are not scheduled. The website still reads its legacy Base44 data; the new API is a one-branch pilot.

## Supabase implementation and pilot
- Project cjwaywprzeirpiwdocaj; PostgreSQL 17; existing empty project in ap-southeast-2.
- Private price_data schema: branches, products, prices, promotions, source_files, import_runs. All six tables have RLS and no anon/authenticated table access. The no-policy INFO advisories are intentional for service-role-only tables.
- price_import_full is service-role-only, transactional, locked per branch/type; validates identity/count/hash, rejects old snapshots and changed content under the same filename.
- SQL regression suite in tests/price-database.sql passed: initial import, replay no-op, rollback, hash mismatch, older file, anonymous denial, replacement, empty promotion snapshot. Test transaction rolled back; no fixture records remain.
- Imported real PriceFull7290027600007-015-012-20261109-185129.gz: 5,939 records; sum of prices 113512.8000 matches the parsed file exactly. This sum is a validation checksum, not a shopping-basket price.
- public.price_search: bounded paginated read-only API with name/identifier search, branch prices and original unit labels; response explicitly says coverage=pilot. HTTP tests passed for name, barcode and non-overlapping pages. Anonymous import returned 401/42501 as expected.
- HTTP search observations from Base44 sandbox: approximately 0.94–1.17 seconds on this pilot; not a full-scale load test.
- 14 Node and 20 Python tests now pass locally, including promotion restrictions, invalid structure, authorization policy and skip-before-download.
- GitHub source validation run 42727688625 succeeded for both full files. This workflow downloads samples only and is not daily sync.
- Imported PromoFull7290027600007-015-012-20261109-185129.gz: 684 promotion definitions, not 684 unique products; full membership/coupon/group conditions preserved. Naive promotion times currently interpreted in Asia/Jerusalem; raw source times retained in terms.
- price-import-gateway Edge Function verifies GitHub-signed OIDC tokens, issuer/audience/expiry, immutable repository and owner IDs, main branch and exact price-sync workflow. Only branch 012/subchain 015 is accepted. No Supabase secret is copied to GitHub. Unsigned and forged requests returned 401.
- service-only price_import_status enables skipping completed files before blob download. GitHub authenticated end-to-end run 42729472056 succeeded: full snapshot replay was accepted as unchanged, then normal mode skipped both completed files before download. Existing import timestamps and record counts stayed unchanged. Schedule remains off pending UI and broader coverage gates.
- Security advisors report intentional public SECURITY DEFINER access on price_search. Reviewed: static bounded SELECT of public product/branch prices only, empty search_path, no dynamic SQL, and no access to customer data or writes. Private tables remain inaccessible. Reference: https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable
- Earlier isolated branch shufersal-source-probe has a successful temporary PostgreSQL test (42544495761). It uses a disposable runner database, not the persistent Supabase database. Reuse verified source-handling lessons rather than activate another production database.

## Next dependency and acceptance gates
Supabase is connected and the first persistent import is complete. Never place database passwords or service-role keys in source or public browser config.
1. Provision isolated PostgreSQL schema with branch-scoped prices, promotion conditions, source timestamps, successful-file ledger and run status.
2. Verify full XML and promotion schema on real files, source pagination, branch IDs, amounts, quantities and membership conditions.
3. Implement transactional replacement per branch; failed or truncated files must leave existing data intact. Handle empty valid promo snapshots explicitly.
4. Test initial full import, same-file no-op, changed-file import, rollback and freshness reporting on a small branch sample.
5. Implement paginated API and promotion consolidation before UI pagination. Do not raise the current 300 limit as a substitute for proper pagination.
6. Validate UI against API, then publish a reviewed checkpoint. Add scheduled imports only after these gates.
7. Add further networks through adapters only after Shufersal succeeds.

Existing limits (including 300 promotion records, legacy scans, and historical prices) remain until external pipeline is connected.
