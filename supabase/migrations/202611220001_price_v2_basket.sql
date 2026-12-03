-- 2026-11-22, applied live (price_v2_live_rows_basket_prices, price_v2_live_chain_drop_temps, price_v2_basket,
-- price_v2_basket_faster):
--  * live_rows gains cents[] (lowest shelf price per ckey, agorot, aligned with ckeys), promo_cents[] (lowest
--    running promotion open to everyone: one unit, no club, no coupon, one item group, no minimum purchase) and
--    promo_to (earliest end of those promotions). On "by weight" merged cards the prices are per kg (kg_price).
--  * refresh_live_chain keeps its set -> sub-chain map in a temporary table; price_v2.set_brands (87 MB) dropped.
--    The database had reached 502 MB (free plan limit 500 MB); with VACUUM FULL of the bloated tables it is 271 MB.
--  * public.price_v2_basket(p_chain, p_category, p_subcategory): the chosen display chain's cards in the category,
--    against every other display chain on the cards both sell (min 50 cards; fruit and vegetables separately, min 10).
alter table price_v2.live_rows add column if not exists cents integer[];
alter table price_v2.live_rows add column if not exists promo_cents integer[];
alter table price_v2.live_rows add column if not exists promo_to timestamptz;
create index if not exists live_rows_product on price_v2.live_rows (product_id);
drop table if exists price_v2.set_brands;
-- 2026-11-22 (price_v2_basket_no_minimum): no minimum of shared products; every chain sharing at least one product
-- is returned. The site leads with chains that sell at least half of the chosen basket.
