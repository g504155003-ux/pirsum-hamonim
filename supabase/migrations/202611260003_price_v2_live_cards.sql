-- Faster price pages (26.11.2026).
-- live_cards: one row per card (product or merged group) that has a price today, with its chains, category, search
-- words and open promotions. Rebuilt by pg_cron (every 5 minutes when prices/categories/merges changed, and hourly).
-- The catalog, the totals and the suggestions read it instead of rebuilding the list from every price row per visit;
-- prices of the shown cards are looked up by product; the store/city path uses an index on prices (run_id, set_no).

create table if not exists price_v2.live_cards (
  card_id integer primary key,
  name text not null,
  scope text not null,
  code text not null,
  category text not null,
  sub text not null,
  ckeys text[] not null,
  tsv tsvector not null,
  promo_ckeys text[] not null default '{}',
  promo_until timestamptz
);
create index if not exists live_cards_cat_name on price_v2.live_cards (category, sub, name, card_id);
create index if not exists live_cards_name on price_v2.live_cards (name, card_id);
create index if not exists live_cards_ckeys on price_v2.live_cards using gin (ckeys);
create index if not exists live_cards_tsv on price_v2.live_cards using gin (tsv);
create index if not exists live_cards_code on price_v2.live_cards (code) where scope = '';
create index if not exists live_cards_promo on price_v2.live_cards using gin (promo_ckeys);
grant all on price_v2.live_cards to service_role;
create index if not exists prices_run_set on price_v2.prices (run_id, set_no);

CREATE OR REPLACE FUNCTION price_v2.rebuild_live_cards()
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n integer;
begin
  create temporary table if not exists lc_tmp (card_id integer, ckeys text[]) on commit drop;
  create temporary table if not exists lp_tmp (card_id integer, ckeys text[], until timestamptz) on commit drop;
  delete from lc_tmp where true;
  delete from lp_tmp where true;
  insert into lc_tmp
  select coalesce(p.merge_group, l.product_id), array_agg(distinct k)
  from price_v2.live_rows l join price_v2.products p on p.product_id = l.product_id
  cross join lateral unnest(l.ckeys) k
  group by 1;
  -- promotions open now (rebuilt at least hourly, so ones that start or end later are picked up)
  insert into lp_tmp
  select coalesce(p.merge_group, l.product_id), array_agg(distinct k), max(coalesce(l.ends_at, 'infinity'))
  from price_v2.live_promo_rows l join price_v2.products p on p.product_id = l.product_id
  cross join lateral unnest(l.ckeys) k
  where coalesce(l.starts_at, '-infinity') <= now() and coalesce(l.ends_at, 'infinity') > now()
  group by 1;
  delete from price_v2.live_cards c where not exists (select 1 from lc_tmp t where t.card_id = c.card_id);
  insert into price_v2.live_cards (card_id, name, scope, code, category, sub, ckeys, tsv, promo_ckeys, promo_until)
  select t.card_id, p.name, p.scope, p.code, coalesce(p.category, 'other'), coalesce(p.sub, 'other'), t.ckeys, to_tsvector('simple', p.name),
    coalesce(lp.ckeys, '{}'), lp.until
  from lc_tmp t join price_v2.products p on p.product_id = t.card_id left join lp_tmp lp on lp.card_id = t.card_id
  on conflict (card_id) do update set name = excluded.name, scope = excluded.scope, code = excluded.code,
    category = excluded.category, sub = excluded.sub, ckeys = excluded.ckeys, tsv = excluded.tsv,
    promo_ckeys = excluded.promo_ckeys, promo_until = excluded.promo_until
  where (live_cards.name, live_cards.category, live_cards.sub, live_cards.ckeys, live_cards.scope, live_cards.code, live_cards.promo_ckeys, live_cards.promo_until)
    is distinct from (excluded.name, excluded.category, excluded.sub, excluded.ckeys, excluded.scope, excluded.code, excluded.promo_ckeys, excluded.promo_until);
  get diagnostics n = row_count;
  return n;
end $function$;

CREATE OR REPLACE FUNCTION price_v2.live_cards_job()
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare mark text; last text;
begin
  select concat_ws('|', (select max(refreshed_at) from price_v2.live_state),
                        (select max(updated_at) from price_v2.product_category),
                        (select count(*) || ':' || coalesce(sum(merge_group::bigint), 0) from price_v2.products where merge_group is not null),
                        date_trunc('hour', now()))
    into mark;
  select value into last from price_v2.settings where key = 'live_cards_mark';
  if last is not distinct from mark then return 'unchanged'; end if;
  perform price_v2.rebuild_live_cards();
  insert into price_v2.settings (key, value) values ('live_cards_mark', mark)
  on conflict (key) do update set value = excluded.value, updated_at = now();
  return 'rebuilt';
end $function$;

select cron.schedule('price-v2-live-cards', '*/5 * * * *', $$set statement_timeout = '300s'; select price_v2.live_cards_job();$$);
select cron.alter_job((select jobid from cron.job where jobname = 'price-v2-daily-compaction'),
  command := 'vacuum (full, analyze) price_v2.live_rows, price_v2.live_promo_rows, price_v2.prices, price_v2.chain_items, price_v2.promo_items, price_v2.store_sets, price_v2.promotions, price_v2.item_attrs, price_v2.stores, price_v2.run_products, price_v2.products, price_v2.product_category, price_v2.live_cards');

-- price_v2_catalog, price_v2_total and price_v2_suggest were rewritten in place on the database to read live_cards
-- (catalog: browse/found CTEs, picked_runs, lateral price and item_attrs lookups, work_mem 16MB; total and suggest:
-- full replacements). Read the live definitions with pg_get_functiondef before changing them again.
