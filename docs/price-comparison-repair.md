# Price comparison repair — 2026-11-10

## Current state
- Base44 app 68bc9c6dd094981d49282e0d; repository g504155003-ux/pirsum-hamonim, main.
- Supabase cjwaywprzeirpiwdocaj, existing Free project in ap-southeast-2.
- Public site deployment and browser verification are pending. Browser preview redirects to Base44 sign-in; connector read/write works.
- Draft PriceComparison page uses Supabase directly, with a publishable key only. It has product pagination, branch/subchain filters, one product card per chain/code/type, branch price groups, promotion conditions, coupon labels, branch lists and source timestamps. No legacy Base44 import/search calls on this page. ShoppingList remains its existing separate feature.
- New API functions price_catalog and price_coverage are bounded static read-only SECURITY DEFINER endpoints; private tables remain inaccessible to anon/authenticated. Keep empty search_path. Security-advisor public-execute notices are intentional for these public product-data APIs.

## Verified imports
GitHub run 42870162612 succeeded for three branches, all six files dated 2026-11-10 18:47:28 (source local wallclock):
| Branch | Subchain | Name | Prices | Promotion definitions |
|---|---|---|---:|---:|
|012|015|יש בני ברק - ירושלים|5938|688|
|095|002|דיל חדרה- קניון אורות|7987|1542|
|096|002|דיל חדרה- הפרדס|6288|1356|
These are per-branch records, not unique products or unique promotions across branches.
Database measured 30 MB after imports.

## Synchronization
- .github/workflows/price-sync.yml schedules 03:17 UTC daily (05:17 Israel winter / 06:17 summer), also supports manual runs.
- OIDC gateway accepts only the pinned GitHub repository/owner IDs, main, exact workflow and allowed events; branch whitelist 015:012, 002:095, 002:096.
- No permanent Supabase secret is stored in GitHub. Gateway uses its own server environment credential.
- Latest complete PriceFull and PromoFull are discovered independently from official portal categories 2/4. Signed blob URLs are transient. Completed files skip before blob download.
- Import is atomic per branch/file type. Failure does not delete prior valid data. The other file type/branch still runs; failure is reported with nonzero job exit and a complete stage summary.
- Snapshot replay and pre-download skip passed previously (42729472056). Updated single-branch sync passed 42869861740 after earlier transient source HTTP failure.
- Old Base44 automation jobs remain disabled.

## Validation
- 14 Node tests, 17 XML parser tests, 3 collector tests, 3 sync failure-isolation tests.
- SQL transaction tests for imports and catalog duplicate consolidation, distinct membership separation, branch filtering and anonymous reads passed; fixture transaction rolled back.
- HTTP smoke test passed: 43 product responses, two pages containing 40 distinct products, unknown-branch filter empty, coverage now three branches. Five parallel HTTP requests completed in ~2.77 seconds on this run; not a per-request SLA.
- Vite production build passed.
- Query optimization replaced repeated large JSON processing with compact materialized CTEs. One-branch 20-product promotions query measured ~213ms DB execution vs ~4325ms initially. Three-branch latency still requires measurement and UI review.
- An attempted derived-table backfill failed due to temporary disk exhaustion and a retry was rejected by automatic approval review. It was abandoned. No promotion_items table exists; database function-only alternative was applied after a bounded read-only test. Do not restore the abandoned migration.
- Supabase security-advisor docs: https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable

## Remaining acceptance gates
1. Authenticate browser preview, test rendered page, mobile layout, request errors and shopping-list interaction.
2. Review promotion group conditions. No savings or per-unit promotion prices are inferred from ambiguous reward codes; coupon membership is not presented as a guaranteed product discount.
3. Assess all-branch storage/runtime against the 500 MB Free quota before expansion. Three branches are a pilot, not full Shufersal coverage. No paid upgrade authorized or performed.
4. Publish reviewed frontend and verify live route only after UI checks.
5. Add other retail chains after Shufersal acceptance; barcode-image enrichment is separate and not implemented.

## Restore points
- Before initial repair: 6af21bd4ae91da2910e99bfa / 8b0a3cfa4db4107610ffdfa3f999ac4653f6739f.
- Saved draft catalog UI: 6af359ce45324886d5d868fd / a5cc40b66cbef45ea3fa35a4138dc26ffb8401b6.
Base44 checkpoints restore code only; Supabase schema/data changes have their own migration history.
