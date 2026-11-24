-- Shopping list: total per chain (lowest shelf price or open promotion), or, with cities, the best store of each chain in each city.
create or replace function public.price_v2_shopping_list(p_items jsonb, p_city text default '')
returns jsonb language sql stable security definer set search_path to '' as $$
with args as (
  select coalesce(string_to_array(nullif(btrim(coalesce(p_city, '')), ''), '|'), '{}') cities
), req as (
  select t.ord, coalesce(t.x->>'key', t.x->>'barcode', t.ord::text) k,
    case when t.x->>'product_id' ~ '^\d{1,9}$' then (t.x->>'product_id')::integer end pid,
    nullif(btrim(coalesce(t.x->>'barcode', '')), '') bc
  from jsonb_array_elements(case when jsonb_typeof(p_items) = 'array' then p_items else '[]'::jsonb end) with ordinality t(x, ord)
  where t.ord <= 100
), res as materialized (
  select r.k, coalesce(p.merge_group, p.product_id) card
  from req r
  left join lateral (
    select p0.product_id, p0.merge_group from price_v2.products p0 where r.pid is not null and p0.product_id = r.pid
    union all
    select p0.product_id, p0.merge_group from price_v2.products p0
    where r.pid is null and r.bc ~ '^\d+$' and p0.scope = '' and p0.code = ltrim(r.bc, '0')
    union all
    select p0.product_id, p0.merge_group from price_v2.products p0
    where r.pid is null and r.bc ~ '^g\d+$' and p0.scope = 'group' and p0.code = substr(r.bc, 2)
    limit 1) p on true
), cards as materialized (
  select distinct card from res where card is not null
), members as materialized (
  select c.card, c.card product_id from cards c
  union all
  select c.card, p.product_id from cards c join price_v2.products p on p.merge_group = c.card
), runs as materialized (
  select c.active_run run_id, c.chain_id, c.name chain_name,
    (select count(distinct coalesce(s.sub_chain_name, s.sub_chain_id)) from price_v2.stores s
      where s.run_id = c.active_run and s.price_file is not null) > 1 multi
  from price_v2.chains c where c.active_run is not null
), labels as materialized (
  select distinct on (ckey) ckey, label from (
    select case when r.multi then r.chain_id || ':' || coalesce(s.sub_chain_name, s.sub_chain_id) else r.chain_id end ckey,
      case when r.multi then coalesce(s.sub_chain_name, r.chain_name || ' ' || s.sub_chain_id) else r.chain_name end label
    from price_v2.stores s join runs r using (run_id) where s.price_file is not null) x
  order by ckey, label
), chain_prices as materialized (
  -- whole chain: lowest shelf price or open promotion; multi-brand chains are listed per brand
  select k.ckey, m.card, min(least(k.c, case when l.promo_to is null or l.promo_to > now() then k.pc end)) / 100.0 v
  from members m
  join price_v2.live_rows l on l.product_id = m.product_id
  cross join lateral unnest(l.ckeys, l.cents, l.promo_cents) k(ckey, c, pc)
  where k.c > 0 and cardinality((select cities from args)) = 0
    and (position(':' in k.ckey) > 0 or not exists (select 1 from runs r where r.chain_id = k.ckey and r.multi))
  group by k.ckey, m.card
), fst as materialized (
  select s.run_id, s.store_no, s.store_id, coalesce(s.name, 'סניף ' || s.store_id) name, s.city, s.address, s.nationwide,
    case when r.multi then r.chain_id || ':' || coalesce(s.sub_chain_name, s.sub_chain_id) else r.chain_id end ckey
  from price_v2.stores s join runs r using (run_id), args a
  where cardinality(a.cities) > 0 and s.price_file is not null and (s.city = any(a.cities) or s.nationwide)
), store_prices as materialized (
  -- chosen cities: shelf price per store
  select f.ckey, f.run_id, f.store_no, m.card, min(r.price) v
  from members m
  join price_v2.prices r on r.product_id = m.product_id
  join fst f on f.run_id = r.run_id
  join price_v2.store_sets ss on ss.run_id = r.run_id and ss.set_no = r.set_no
  where get_bit(ss.bitmap, f.store_no) = 1 and r.price > 0
  group by f.ckey, f.run_id, f.store_no, m.card
), store_tot as (
  select ckey, run_id, store_no, count(*) n, sum(v) total, jsonb_object_agg(card::text, round(v, 2)) items
  from store_prices group by ckey, run_id, store_no
), best_store as (
  -- the best store of each chain in each city (online stores form a group of their own), for splitting a purchase
  select distinct on (st.ckey, f.nationwide, coalesce(f.city, '')) st.*, f.store_id, f.name, f.city, f.address, f.nationwide
  from store_tot st join fst f on f.run_id = st.run_id and f.store_no = st.store_no
  order by st.ckey, f.nationwide, coalesce(f.city, ''), st.n desc, st.total, f.name
), chain_tot as (
  select ckey, count(*) n, sum(v) total, jsonb_object_agg(card::text, round(v, 2)) items from chain_prices group by ckey
), rows as (
  select ckey, n, total, items, null::jsonb store from chain_tot
  union all
  select ckey, n, total, items, jsonb_build_object('store_id', store_id, 'name', name, 'city', city, 'address', address, 'online', nationwide)
  from best_store
)
select jsonb_build_object(
  'mode', case when cardinality((select cities from args)) > 0 then 'store' else 'chain' end,
  'cards', (select count(*) from cards),
  'resolved', coalesce((select jsonb_object_agg(k, card) from res where card is not null), '{}'::jsonb),
  'results', coalesce((select jsonb_agg(jsonb_build_object('chain_id', r.ckey, 'chain_name', coalesce(l.label, r.ckey),
       'count', r.n, 'total', round(r.total, 2), 'items', r.items, 'store', r.store) order by r.n desc, r.total)
     from rows r left join labels l using (ckey)), '[]'::jsonb),
  'source', 'supabase-v2');
$$;
revoke all on function public.price_v2_shopping_list(jsonb, text) from public;
grant execute on function public.price_v2_shopping_list(jsonb, text) to anon, authenticated, service_role;
