-- 2026-11-19, applied live (price_v2_live_per_chain, price_v2_live_masks_materialized, price_v2_live_analyze_set_brands,
-- price_v2_catalog_live_rows, price_v2_promo_products_alias):
--  * The morning import failed: one rebuild of all live lists ran past its time limit on a busy database, and
--    parallel product uploads deadlocked. Now:
--  * price_v2.live_rows (chain_id, product_id, ckeys) and price_v2.live_promo_rows (chain_id, product_id,
--    starts_at, ends_at, ckeys) hold each chain's own product ids; the catalog maps them to merged cards when
--    reading (coalesce(merge_group, product_id)), so merge changes need no rebuild.
--  * price_v2.refresh_live_chain(chain) rebuilds one chain (Shufersal, the largest, ~6 s); public.price_v2_refresh_live()
--    refreshes one chain whose run changed and returns how many remain; categorize.py calls it until none remain.
--  * price_v2.live_state (chain_id, run_id, refreshed_at) records what each chain's rows were built from.
--  * price_v2_load('products'): rows inserted in key order under an advisory lock, lock_timeout 90 s.
--  * live_cards, live_promo_cards and refresh_live_products() were dropped.
create table if not exists price_v2.live_rows (chain_id text not null, product_id integer not null, ckeys text[] not null, primary key (chain_id, product_id));
create table if not exists price_v2.live_promo_rows (chain_id text not null, product_id integer not null, starts_at timestamptz, ends_at timestamptz, ckeys text[] not null);
create index if not exists live_promo_rows_chain on price_v2.live_promo_rows (chain_id);
create table if not exists price_v2.live_state (chain_id text primary key, run_id integer, refreshed_at timestamptz not null default now());
drop table if exists price_v2.live_cards;
drop table if exists price_v2.live_promo_cards;
