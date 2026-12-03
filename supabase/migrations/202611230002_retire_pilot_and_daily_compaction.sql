-- 2026-11-23, applied live:
--  * The first Shufersal pilot (schema price_data, its public functions and the "Shufersal Supabase pilot" workflow)
--    is retired: the site has used price_v2 only since November.
--  * The daily import deletes and rewrites most rows, and the space of deleted rows is not given back, so the
--    database grew from 271 MB to 394 MB in a day (free plan limit 500 MB). pg_cron compacts the large tables
--    daily at 05:15 UTC, after the morning import.
drop function if exists public.price_coverage, public.price_catalog, public.price_import_full, public.price_search, public.price_import_status;
drop schema if exists price_data cascade;

create extension if not exists pg_cron;
select cron.schedule('price-v2-daily-compaction', '15 5 * * *',
  $$vacuum (full, analyze) price_v2.live_rows, price_v2.live_promo_rows, price_v2.prices, price_v2.chain_items,
    price_v2.promo_items, price_v2.store_sets, price_v2.promotions, price_v2.item_attrs, price_v2.stores,
    price_v2.run_products, price_v2.products, price_v2.product_category$$);
