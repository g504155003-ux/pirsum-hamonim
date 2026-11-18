-- Speed: the catalog timed out (anon has a short statement timeout) because it looked up prices for all
-- ~90,000 products on every visit. Applied live on 2026-11-18 (price_v2_live_products, price_v2_catalog_use_live_products,
-- price_v2_live_promos, price_v2_promo_branch_gate, price_v2_narrow_live, price_v2_narrow_live_hashed):
--  * price_v2.live_products (product_id, chain_id): cards with a price today, per chain.
--  * price_v2.live_promos (product_id, chain_id, starts_at, ends_at): cards with a promotion open to everyone.
--  * price_v2.refresh_live_products() rebuilds both; refresh_merges() calls it, so it runs after every import
--    and after every change on the merges admin page (about 3 s).
--  * price_v2_catalog / price_v2_total use them when no store, city or sub-chain is picked; with such a filter
--    they build "narrow_live" once per request (cards with a price in the picked stores) instead of a lookup per product.
--  * The "promotions" branch that is not needed is skipped by a one-time condition; offers are looked up only
--    for the products shown (lateral ... offset 0).
--  * anon statement_timeout raised from 3s to 12s; the site retries a failed request once.
create table if not exists price_v2.live_products (product_id integer not null, chain_id text not null, primary key (product_id, chain_id));
create table if not exists price_v2.live_promos (product_id integer not null, chain_id text not null, starts_at timestamptz, ends_at timestamptz);
create index if not exists live_promos_product on price_v2.live_promos (product_id);
alter table price_v2.live_products enable row level security;
alter table price_v2.live_promos enable row level security;
alter role anon set statement_timeout = '12s';
-- 2026-11-19: refresh_live_products() uses 'delete from price_v2.live_promos where true' -- the API (safeupdate)
-- rejects a DELETE without WHERE, which failed the categorize job of the 18 Nov imports.
