-- Public read API for the grouped model, plus city names on stores.
alter table price_v2.stores add column if not exists city text;
create index if not exists products_name_order_idx on price_v2.products(name, product_id);
create index if not exists prices_product_idx on price_v2.prices(product_id);
create index if not exists promo_items_product_only_idx on price_v2.promo_items(product_id);

-- Store rows now carry the resolved city name as a 13th value.
do $do$
declare src text;
begin
 select pg_get_functiondef('public.price_v2_load(integer,text,jsonb)'::regprocedure) into src;
 if position('city_code, address, zip, price_file, price_time, promo_file, promo_time, city)' in src) = 0 then
   src := replace(src,
     'city_code, address, zip, price_file, price_time, promo_file, promo_time)',
     'city_code, address, zip, price_file, price_time, promo_file, promo_time, city)');
   src := replace(src,
     'x->>8, (x->>9)::timestamp, x->>10, (x->>11)::timestamp',
     'x->>8, (x->>9)::timestamp, x->>10, (x->>11)::timestamp, nullif(x->>12,'''')');
   execute src;
 end if;
end $do$;

create or replace function public.price_v2_coverage()
returns jsonb language sql stable security definer set search_path = ''
as $$
with st as (
 select s.*, c.name chain_name from price_v2.chains c
 join price_v2.stores s on s.run_id = c.active_run where s.price_file is not null
), lim as (select (now() at time zone 'Asia/Jerusalem') - interval '48 hours' t)
select jsonb_build_object(
 'chains', coalesce((select jsonb_agg(x order by x->>'name') from (
   select jsonb_build_object('chain_id', st.chain_id, 'name', max(st.chain_name), 'stores', count(*),
     'price_time', max(st.price_time), 'promo_time', max(st.promo_time),
     'stale_stores', count(*) filter (where st.price_time < (select t from lim)),
     'sub_chains', (select jsonb_agg(jsonb_build_object('sub_chain_id', q.sub_chain_id, 'name', q.nm, 'stores', q.n) order by q.nm)
        from (select s2.sub_chain_id, coalesce(max(s2.sub_chain_name), s2.sub_chain_id) nm, count(*) n
              from st s2 where s2.chain_id = st.chain_id group by s2.sub_chain_id) q)) x
   from st group by st.chain_id) c), '[]'::jsonb),
 'cities', coalesce((select jsonb_agg(jsonb_build_object('city', q.city, 'stores', q.n) order by q.city)
   from (select city, count(*) n from st where city is not null group by city) q), '[]'::jsonb));
$$;

create or replace function public.price_v2_stores(p_chain text default '', p_sub_chain text default '', p_city text default '')
returns jsonb language sql stable security definer set search_path = ''
as $$
select jsonb_build_object('stores', coalesce(jsonb_agg(x order by x->>'name'), '[]'::jsonb)) from (
 select jsonb_build_object('chain_id', s.chain_id, 'chain_name', c.name, 'sub_chain_id', s.sub_chain_id,
   'sub_chain', coalesce(s.sub_chain_name, s.sub_chain_id), 'store_id', s.store_id,
   'name', coalesce(s.name, 'סניף ' || s.store_id), 'city', s.city, 'address', s.address,
   'price_time', s.price_time, 'promo_time', s.promo_time,
   'stale', s.price_time < (now() at time zone 'Asia/Jerusalem') - interval '48 hours') x
 from price_v2.chains c join price_v2.stores s on s.run_id = c.active_run
 where s.price_file is not null
   and (coalesce(p_chain,'') = '' or s.chain_id = p_chain)
   and (coalesce(p_sub_chain,'') = '' or s.sub_chain_id = p_sub_chain)
   and (coalesce(p_city,'') = '' or s.city = p_city)
 limit 1500) q;
$$;

-- Stores of one price group, or of one offer (stores present in both sets).
create or replace function public.price_v2_set_stores(p_run integer, p_set integer, p_set2 integer default null)
returns jsonb language sql stable security definer set search_path = ''
as $$
select jsonb_build_object('stores', coalesce(jsonb_agg(jsonb_build_object('store_id', s.store_id,
   'sub_chain_id', s.sub_chain_id, 'sub_chain', coalesce(s.sub_chain_name, s.sub_chain_id),
   'name', coalesce(s.name, 'סניף ' || s.store_id), 'city', s.city, 'price_time', s.price_time)
   order by s.city nulls last, s.name), '[]'::jsonb))
from price_v2.chains c
join price_v2.stores s on s.run_id = c.active_run
join price_v2.store_sets a on a.run_id = s.run_id and a.set_no = p_set
left join price_v2.store_sets b on b.run_id = s.run_id and b.set_no = p_set2
where c.active_run = p_run and s.price_file is not null and get_bit(a.bitmap, s.store_no) = 1
  and (p_set2 is null or (b.bitmap is not null and get_bit(b.bitmap, s.store_no) = 1));
$$;

create or replace function public.price_v2_catalog(
 p_query text default '', p_mode text default 'search', p_chain text default '', p_sub_chain text default '',
 p_store text default '', p_city text default '', p_limit integer default 20, p_offset integer default 0)
returns jsonb language sql stable security definer set search_path = ''
as $$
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
 select c.active_run run_id, c.chain_id, c.name chain_name from price_v2.chains c, args a
 where c.active_run is not null and (a.chain = '' or c.chain_id = a.chain)
), fst as materialized (
 select s.run_id, s.store_no, s.store_id, s.sub_chain_id, s.name, s.city, s.sub_chain_name, s.price_time
 from price_v2.stores s join runs r using (run_id), args a
 where s.price_file is not null and (a.sub = '' or s.sub_chain_id = a.sub)
   and (a.store = '' or s.store_id = a.store) and (a.city = '' or s.city = a.city)
), okset as materialized (
 select ss.run_id, ss.set_no from price_v2.store_sets ss join runs r using (run_id), args a
 where a.narrow and exists (select 1 from fst f where f.run_id = ss.run_id and get_bit(ss.bitmap, f.store_no) = 1)
), promo_products as materialized (
 select distinct i.product_id from price_v2.promo_items i join runs r using (run_id)
 join price_v2.promotions m on m.run_id = i.run_id and m.pid_no = i.pid_no, args a
 where a.mode = 'promotions' and coalesce(m.starts_at, '-infinity') <= now() and coalesce(m.ends_at, 'infinity') > now()
   and (not a.narrow or (i.run_id, i.set_no) in (select run_id, set_no from okset))
), matches as materialized (
 select p.product_id, p.name from price_v2.products p, args a
 where ((a.q = '' and a.mode <> 'search') or (length(a.q) between 2 and 100 and
        ((p.scope = '' and p.code = ltrim(a.q, '0')) or to_tsvector('simple', p.name) @@ (select query from tsq))))
   and exists (select 1 from price_v2.prices r join runs rn on rn.run_id = r.run_id
     where r.product_id = p.product_id
       and (not a.narrow or (r.run_id, r.set_no) in (select run_id, set_no from okset)))
   and (a.mode <> 'promotions' or p.product_id in (select product_id from promo_products))
 order by p.name, p.product_id
 limit (select lim + 1 from args) offset (select off from args)
), selected as (
 select * from matches order by name, product_id limit (select lim from args)
), price_groups as (
 select sel.product_id, rn.chain_id, rn.chain_name, r.run_id, r.set_no, r.price, r.unit_price, g.n, g.stores, g.subs
 from selected sel
 join price_v2.prices r on r.product_id = sel.product_id
 join runs rn on rn.run_id = r.run_id
 join price_v2.store_sets ss on ss.run_id = r.run_id and ss.set_no = r.set_no
 cross join lateral (
   select count(*) n,
     case when count(*) <= 12 then jsonb_agg(jsonb_build_object('store_id', f.store_id, 'sub_chain_id', f.sub_chain_id,
        'name', coalesce(f.name, 'סניף ' || f.store_id), 'city', f.city,
        'sub_chain', coalesce(f.sub_chain_name, f.sub_chain_id)) order by f.city nulls last, f.name) end stores,
     (select jsonb_agg(jsonb_build_object('sub_chain', q.nm, 'stores', q.n) order by q.n desc, q.nm)
        from (select coalesce(f2.sub_chain_name, f2.sub_chain_id) nm, count(*) n from fst f2
              where f2.run_id = r.run_id and get_bit(ss.bitmap, f2.store_no) = 1 group by 1) q) subs
   from fst f where f.run_id = r.run_id and get_bit(ss.bitmap, f.store_no) = 1) g
 where g.n > 0
), chain_prices as (
 select product_id, chain_id, min(price) low,
   jsonb_build_object('chain_id', chain_id, 'chain_name', max(chain_name), 'min_price', min(price), 'max_price', max(price),
     'prices', jsonb_agg(jsonb_build_object('price', price, 'unit_price', unit_price, 'store_count', n,
        'sub_chains', subs, 'stores', stores, 'run_id', run_id, 'set_no', set_no) order by price, n desc)) data
 from price_groups group by product_id, chain_id
), offers as (
 select sel.product_id, jsonb_agg(jsonb_build_object(
     'chain_id', rn.chain_id, 'chain_name', rn.chain_name, 'promotion_id', m.promotion_id,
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
   select count(*) n,
     case when count(*) <= 12 then jsonb_agg(jsonb_build_object('store_id', f.store_id, 'sub_chain_id', f.sub_chain_id,
        'name', coalesce(f.name, 'סניף ' || f.store_id), 'city', f.city,
        'sub_chain', coalesce(f.sub_chain_name, f.sub_chain_id)) order by f.city nulls last, f.name) end stores
   from fst f where f.run_id = i.run_id and get_bit(sa.bitmap, f.store_no) = 1 and get_bit(sb.bitmap, f.store_no) = 1) g
 where coalesce(m.starts_at, '-infinity') <= now() and coalesce(m.ends_at, 'infinity') > now() and g.n > 0
 group by sel.product_id
), products as (
 select sel.name, sel.product_id, jsonb_build_object(
   'product_id', p.product_id,
   'barcode', case when p.scope = '' then p.code else split_part(p.code, ':', 2) end,
   'shared_barcode', p.scope = '', 'product_name', p.name, 'manufacturer', p.manufacturer,
   'quantity', p.quantity, 'unit_qty', p.unit_qty, 'unit_of_measure', p.unit_of_measure, 'is_weighted', p.is_weighted,
   'min_price', (select min(low) from chain_prices cp where cp.product_id = sel.product_id),
   'chains', coalesce((select jsonb_agg(cp.data order by cp.low, cp.chain_id) from chain_prices cp where cp.product_id = sel.product_id), '[]'::jsonb),
   'offers', coalesce((select o.data from offers o where o.product_id = sel.product_id), '[]'::jsonb)) product
 from selected sel join price_v2.products p using (product_id)
)
select jsonb_build_object(
 'results', coalesce((select jsonb_agg(product order by name, product_id) from products), '[]'::jsonb),
 'has_more', (select count(*) from matches) > (select lim from args),
 'limit', (select lim from args), 'offset', (select off from args), 'source', 'supabase-v2');
$$;

revoke all on function public.price_v2_coverage(), public.price_v2_stores(text,text,text),
 public.price_v2_set_stores(integer,integer,integer),
 public.price_v2_catalog(text,text,text,text,text,text,integer,integer) from public;
grant execute on function public.price_v2_coverage(), public.price_v2_stores(text,text,text),
 public.price_v2_set_stores(integer,integer,integer),
 public.price_v2_catalog(text,text,text,text,text,text,integer,integer) to anon, authenticated, service_role;
