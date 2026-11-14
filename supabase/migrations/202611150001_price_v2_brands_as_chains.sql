-- Sub-chains (Shufersal Deal, Be, Yesh Chesed ...) are shown as chains of their own.
-- A "brand" is the published sub-chain name; chains with one brand keep the chain name.
-- p_sub_chain now carries the brand name; price_v2_coverage gains "brands" (what the page lists as chains).

create or replace function public.price_v2_catalog(p_query text default ''::text, p_mode text default 'search'::text, p_chain text default ''::text, p_sub_chain text default ''::text, p_store text default ''::text, p_city text default ''::text, p_limit integer default 20, p_offset integer default 0)
 returns jsonb language sql stable security definer set search_path to ''
as $function$
with args as (
 select btrim(coalesce(p_query,'')) q, coalesce(p_mode,'search') mode, coalesce(p_chain,'') chain,
  coalesce(p_sub_chain,'') sub, coalesce(p_store,'') store, coalesce(p_city,'') city,
  (coalesce(p_sub_chain,'') <> '' or coalesce(p_store,'') <> '' or coalesce(p_city,'') <> '') narrow,
  least(greatest(coalesce(p_limit,20),1),40) lim, least(greatest(coalesce(p_offset,0),0),100000) off
), tsq as (
 select to_tsquery('simple', string_agg(w || ':*', ' & ')) query
 from args a, regexp_split_to_table(regexp_replace(left(a.q,100), '[^0-9A-Za-zא-ת]+', ' ', 'g'), ' ') w
 where w <> ''
), runs as materialized (
 select c.active_run run_id, c.chain_id, c.name chain_name, c.kind,
   (select count(distinct coalesce(s.sub_chain_name, s.sub_chain_id)) from price_v2.stores s
     where s.run_id = c.active_run and s.price_file is not null) > 1 multi
 from price_v2.chains c
 where c.active_run is not null
), fst as materialized (
 -- every store that may be displayed; "picked" marks the stores the visitor filtered by
 select s.run_id, s.store_no, s.store_id, s.sub_chain_id, s.name, s.city, s.price_time, s.nationwide,
   case when r.multi then r.chain_id || ':' || coalesce(s.sub_chain_name, s.sub_chain_id) else r.chain_id end ckey,
   case when r.multi then coalesce(s.sub_chain_name, r.chain_name || ' ' || s.sub_chain_id) else r.chain_name end label,
   case when r.multi then coalesce(s.sub_chain_name, s.sub_chain_id) end brand,
   ((a.chain = '' or s.chain_id = a.chain) and (a.sub = '' or coalesce(s.sub_chain_name, s.sub_chain_id) = a.sub)
     and (a.store = '' or s.store_id = a.store)) picked
 from price_v2.stores s join runs r using (run_id), args a
 where s.price_file is not null and (a.city = '' or s.city = a.city or s.nationwide)
   and (a.store = '' or s.store_id = a.store
        or not ((a.chain = '' or s.chain_id = a.chain) and (a.sub = '' or coalesce(s.sub_chain_name, s.sub_chain_id) = a.sub)))
), okset as materialized (
 select ss.run_id, ss.set_no from price_v2.store_sets ss join runs r using (run_id), args a
 where a.narrow and (a.chain = '' or r.chain_id = a.chain)
   and exists (select 1 from fst f where f.run_id = ss.run_id and f.picked and get_bit(ss.bitmap, f.store_no) = 1)
), promo_products as materialized (
 select distinct i.product_id from price_v2.promo_items i join runs r using (run_id)
 join price_v2.promotions m on m.run_id = i.run_id and m.pid_no = i.pid_no, args a
 where a.mode = 'promotions' and (a.chain = '' or r.chain_id = a.chain) and coalesce(m.starts_at, '-infinity') <= now() and coalesce(m.ends_at, 'infinity') > now()
   and (not a.narrow or (i.run_id, i.set_no) in (select run_id, set_no from okset))
), matches as materialized (
 select p.product_id, p.name from price_v2.products p, args a
 where ((a.q = '' and a.mode <> 'search') or (length(a.q) between 2 and 100 and
        ((p.scope = '' and p.code = ltrim(a.q, '0'))
         or (case when a.q ~ '^#\d{1,9}$' then p.product_id = substr(a.q, 2)::integer else false end)
         or to_tsvector('simple', p.name) @@ (select query from tsq))))
   and exists (select 1 from price_v2.prices r join runs rn on rn.run_id = r.run_id
     where r.product_id = p.product_id and (a.chain = '' or rn.chain_id = a.chain)
       and (not a.narrow or (r.run_id, r.set_no) in (select run_id, set_no from okset)))
   and (a.mode <> 'promotions' or p.product_id in (select product_id from promo_products))
 order by p.name, p.product_id
 limit (select lim + 1 from args) offset (select off from args)
), selected as (
 select * from matches order by name, product_id limit (select lim from args)
), price_groups as (
 select sel.product_id, rn.kind, r.run_id, r.set_no, r.price, r.unit_price, g.ckey, g.label, g.brand, g.n, g.stores, g.newest
 from selected sel
 join price_v2.prices r on r.product_id = sel.product_id
 join runs rn on rn.run_id = r.run_id
 join price_v2.store_sets ss on ss.run_id = r.run_id and ss.set_no = r.set_no
 cross join lateral (
   select f.ckey, max(f.label) label, max(f.brand) brand, count(*) n, max(f.price_time) newest,
     case when count(*) <= 12 then jsonb_agg(jsonb_build_object('store_id', f.store_id, 'sub_chain_id', f.sub_chain_id,
        'name', coalesce(f.name, 'סניף ' || f.store_id), 'city', f.city) order by f.city nulls last, f.name) end stores
   from fst f where f.run_id = r.run_id and get_bit(ss.bitmap, f.store_no) = 1
   group by f.ckey) g
), chain_prices as (
 select pg.product_id, pg.ckey, min(pg.price) low,
   jsonb_build_object('chain_id', pg.ckey, 'chain_name', max(pg.label), 'kind', max(pg.kind),
     'min_price', min(pg.price), 'max_price', max(pg.price), 'price_time', max(pg.newest),
     'item_name', max(ci.name), 'pack_qty', max(ci.pack_qty), 'pack_unit', max(ci.pack_unit),
     'unit_price', case when max(ci.pack_qty) > 0 then round(min(pg.price) / max(ci.pack_qty), 2) end,
     'tags', (jsonb_agg(ci.tags) filter (where ci.tags is not null))->0,
     'prices', jsonb_agg(jsonb_build_object('price', pg.price, 'unit_price', pg.unit_price, 'store_count', pg.n,
        'stores', pg.stores, 'run_id', pg.run_id, 'set_no', pg.set_no, 'brand', pg.brand) order by pg.price, pg.n desc)) data
 from price_groups pg
 left join price_v2.chain_items ci on ci.run_id = pg.run_id and ci.product_id = pg.product_id
 group by pg.product_id, pg.ckey
), offers as (
 select sel.product_id, jsonb_agg(jsonb_build_object(
     'chain_id', rn.chain_id, 'chain_name', g.labels, 'chain_keys', g.ckeys, 'promotion_id', m.promotion_id,
     'description', m.description, 'starts_at', m.starts_at, 'ends_at', m.ends_at,
     'conditions', m.terms - 'Groups',
     'group', (select grp from jsonb_array_elements(m.terms->'Groups') grp where grp->>'GroupID' = i.group_id::text limit 1),
     'total_groups', jsonb_array_length(m.terms->'Groups'),
     'item', ia.attrs, 'store_count', g.n, 'stores', g.stores,
     'run_id', i.run_id, 'item_set', i.set_no, 'promo_set', m.set_no)
   order by m.ends_at, m.description, g.n desc) data
 from selected sel
 join price_v2.promo_items i on i.product_id = sel.product_id
 join runs rn on rn.run_id = i.run_id
 join price_v2.promotions m on m.run_id = i.run_id and m.pid_no = i.pid_no
 join price_v2.item_attrs ia on ia.run_id = i.run_id and ia.attr_no = i.attr_no
 join price_v2.store_sets sa on sa.run_id = i.run_id and sa.set_no = i.set_no
 join price_v2.store_sets sb on sb.run_id = m.run_id and sb.set_no = m.set_no
 cross join lateral (
   select count(*) n, string_agg(distinct f.label, ' · ') labels, jsonb_agg(distinct f.ckey) ckeys,
     case when count(*) <= 12 then jsonb_agg(jsonb_build_object('store_id', f.store_id, 'sub_chain_id', f.sub_chain_id,
        'name', coalesce(f.name, 'סניף ' || f.store_id), 'city', f.city) order by f.city nulls last, f.name) end stores
   from fst f where f.run_id = i.run_id and get_bit(sa.bitmap, f.store_no) = 1 and get_bit(sb.bitmap, f.store_no) = 1) g
 where coalesce(m.starts_at, '-infinity') <= now() and coalesce(m.ends_at, 'infinity') > now() and g.n > 0
 group by sel.product_id
), products as (
 select sel.name, sel.product_id, jsonb_build_object(
   'product_id', p.product_id,
   'barcode', case when p.scope = '' then p.code else split_part(p.code, ':', 2) end,
   'shared_barcode', p.scope = '', 'product_name', p.name, 'manufacturer', p.manufacturer,
   'quantity', p.quantity, 'unit_qty', p.unit_qty, 'unit_of_measure', p.unit_of_measure, 'is_weighted', p.is_weighted,
   'kashrut', coalesce((select jsonb_agg(jsonb_build_object('tag', t.tag, 'source', sc.name) order by t.tag)
       from price_v2.product_tags t left join price_v2.chains sc on sc.chain_id = t.source_chain
       where t.scope = p.scope and t.code = p.code), '[]'::jsonb),
   'min_price', (select min(low) from chain_prices cp where cp.product_id = sel.product_id),
   'chains', coalesce((select jsonb_agg(cp.data order by cp.low, cp.ckey) from chain_prices cp where cp.product_id = sel.product_id), '[]'::jsonb),
   'offers', coalesce((select o.data from offers o where o.product_id = sel.product_id), '[]'::jsonb)) product
 from selected sel join price_v2.products p using (product_id)
)
select jsonb_build_object(
 'results', coalesce((select jsonb_agg(product order by name, product_id) from products), '[]'::jsonb),
 'has_more', (select count(*) from matches) > (select lim from args),
 'limit', (select lim from args), 'offset', (select off from args), 'source', 'supabase-v2');
$function$;

create or replace function public.price_v2_coverage()
 returns jsonb language sql stable security definer set search_path to ''
as $function$
with st0 as (
 select s.*, c.name chain_name, c.kind, coalesce(s.sub_chain_name, s.sub_chain_id) brand_name from price_v2.chains c
 join price_v2.stores s on s.run_id = c.active_run where s.price_file is not null
), multi as (
 select chain_id, count(distinct brand_name) > 1 multi from st0 group by chain_id
), st as (
 select st0.*, case when m.multi then st0.brand_name end brand from st0 join multi m using (chain_id)
), lim as (select (now() at time zone 'Asia/Jerusalem') - interval '48 hours' t)
select jsonb_build_object(
 -- "chains": one entry per publishing chain (the importer relies on it)
 'chains', coalesce((select jsonb_agg(x order by x->>'name') from (
   select jsonb_build_object('chain_id', st.chain_id, 'name', max(st.chain_name), 'kind', max(st.kind), 'stores', count(*),
     'nationwide', bool_or(st.nationwide),
     'price_time', max(st.price_time), 'promo_time', max(st.promo_time),
     'stale_stores', count(*) filter (where st.price_time < (select t from lim)),
     'sub_chains', (select jsonb_agg(jsonb_build_object('sub_chain_id', q.sub_chain_id, 'name', q.nm, 'stores', q.n) order by q.nm)
        from (select s2.sub_chain_id, coalesce(max(s2.sub_chain_name), s2.sub_chain_id) nm, count(*) n
              from st s2 where s2.chain_id = st.chain_id group by s2.sub_chain_id) q)) x
   from st group by st.chain_id) c), '[]'::jsonb),
 -- "brands": what the visitor sees as chains; a sub-chain is a chain of its own
 'brands', coalesce((select jsonb_agg(x order by x->>'name') from (
   select jsonb_build_object(
     'chain_id', case when st.brand is null then st.chain_id else st.chain_id || ':' || st.brand end,
     'name', coalesce(st.brand, max(st.chain_name)), 'kind', max(st.kind), 'stores', count(*),
     'nationwide', bool_or(st.nationwide),
     'price_time', max(st.price_time), 'promo_time', max(st.promo_time),
     'stale_stores', count(*) filter (where st.price_time < (select t from lim))) x
   from st group by st.chain_id, st.brand) c), '[]'::jsonb),
 'cities', coalesce((select jsonb_agg(jsonb_build_object('city', q.city, 'stores', q.n) order by q.city)
   from (select city, count(*) n from st where city is not null group by city) q), '[]'::jsonb));
$function$;

create or replace function public.price_v2_stores(p_chain text default ''::text, p_sub_chain text default ''::text, p_city text default ''::text)
 returns jsonb language sql stable security definer set search_path to ''
as $function$
select jsonb_build_object('stores', coalesce(jsonb_agg(x order by x->>'name'), '[]'::jsonb)) from (
 select jsonb_build_object('chain_id', s.chain_id, 'chain_name', c.name, 'sub_chain_id', s.sub_chain_id,
   'sub_chain', coalesce(s.sub_chain_name, s.sub_chain_id), 'store_id', s.store_id,
   'name', coalesce(s.name, 'סניף ' || s.store_id), 'city', s.city, 'address', s.address, 'nationwide', s.nationwide,
   'price_time', s.price_time, 'promo_time', s.promo_time,
   'stale', s.price_time < (now() at time zone 'Asia/Jerusalem') - interval '48 hours') x
 from price_v2.chains c join price_v2.stores s on s.run_id = c.active_run
 where s.price_file is not null
   and (coalesce(p_chain,'') = '' or s.chain_id = p_chain)
   and (coalesce(p_sub_chain,'') = '' or coalesce(s.sub_chain_name, s.sub_chain_id) = p_sub_chain)
   and (coalesce(p_city,'') = '' or s.city = p_city or s.nationwide)
 limit 1500) q;
$function$;

drop function if exists public.price_v2_set_stores(integer, integer, integer);
create function public.price_v2_set_stores(p_run integer, p_set integer, p_set2 integer default null, p_brand text default null)
 returns jsonb language sql stable security definer set search_path to ''
as $function$
select jsonb_build_object('stores', coalesce(jsonb_agg(jsonb_build_object('store_id', s.store_id,
   'sub_chain_id', s.sub_chain_id, 'sub_chain', coalesce(s.sub_chain_name, s.sub_chain_id),
   'name', coalesce(s.name, 'סניף ' || s.store_id), 'city', s.city, 'price_time', s.price_time)
   order by s.city nulls last, s.name), '[]'::jsonb))
from price_v2.chains c
join price_v2.stores s on s.run_id = c.active_run
join price_v2.store_sets a on a.run_id = s.run_id and a.set_no = p_set
left join price_v2.store_sets b on b.run_id = s.run_id and b.set_no = p_set2
where c.active_run = p_run and s.price_file is not null and get_bit(a.bitmap, s.store_no) = 1
  and (p_set2 is null or (b.bitmap is not null and get_bit(b.bitmap, s.store_no) = 1))
  and (coalesce(p_brand, '') = '' or coalesce(s.sub_chain_name, s.sub_chain_id) = p_brand);
$function$;
revoke all on function public.price_v2_set_stores(integer, integer, integer, text) from public;
grant execute on function public.price_v2_set_stores(integer, integer, integer, text) to anon, authenticated, service_role;
