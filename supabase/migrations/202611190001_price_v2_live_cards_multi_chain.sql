-- 2026-11-19, applied live (price_v2_live_by_display_chain ... price_v2_refresh_live_action):
--  * Replaces live_products/live_promos with price_v2.live_cards (product_id, chains text[]) and
--    price_v2.live_promo_cards (product_id, starts_at, ends_at, chains text[]). "chains" holds display chains:
--    "<chain>" and, for chains whose sub-chains are shown as chains, "<chain>:<sub-chain>".
--  * price_v2.set_brands (unlogged): which sub-chains each store group reaches, from per-sub-chain bit masks
--    over store_sets.bitmap (get_bit order: low bit of each byte first).
--  * price_v2.refresh_live_products() rebuilds all three (about 40 s); public.price_v2_refresh_live() is a
--    gateway action of its own ("refresh_live"), called by categorize.py after refresh_categories.
--  * price_v2.refresh_live_for(cards) updates a few cards after a change on the merges admin page.
--  * price_v2_catalog / price_v2_total: p_chain accepts several display chains separated by commas
--    (price_v2.chain_keys); a sub-chain no longer forces the per-store path; listed cards come from one
--    "eligible" set (live_cards, or narrow_live with a store or city filter) that the planner hashes.
create table if not exists price_v2.live_cards (product_id integer primary key, chains text[] not null);
create table if not exists price_v2.live_promo_cards (product_id integer not null, starts_at timestamptz, ends_at timestamptz, chains text[] not null);
create index if not exists live_promo_cards_product on price_v2.live_promo_cards (product_id);
create unlogged table if not exists price_v2.set_brands (run_id integer not null, set_no integer not null, ckey text not null, primary key (run_id, set_no, ckey));
drop table if exists price_v2.live_products;
drop table if exists price_v2.live_promos;
