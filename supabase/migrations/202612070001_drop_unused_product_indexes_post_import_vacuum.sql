-- The catalog reads price_v2.live_cards now; these product indexes were never scanned.
drop index if exists price_v2.products_category_sub;
drop index if exists price_v2.products_name_order_idx;
drop index if exists price_v2.products_category_name;
drop index if exists price_v2.products_name_idx;

-- A plain (non-locking) vacuum after the morning and noon imports, so the next import reuses the freed space.
select cron.schedule('price-v2-post-import-vacuum', '0 6,12 * * *',
  'vacuum (analyze) price_v2.live_rows, price_v2.live_promo_rows, price_v2.prices, price_v2.chain_items, price_v2.promo_items, price_v2.store_sets, price_v2.promotions, price_v2.item_attrs, price_v2.run_products, price_v2.products, price_v2.live_cards');
