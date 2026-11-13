-- Per-chain item details (own name, pack size, markings), kashrut tags per product,
-- nationwide stores (a weekly sale with no city), and unit-price comparison in the read API.
alter table price_v2.chains add column if not exists kind text not null default 'stores'
  check (kind in ('stores', 'weekly_sale'));
alter table price_v2.stores add column if not exists nationwide boolean not null default false;
create table if not exists price_v2.chain_items (
 run_id integer not null, product_id integer not null,
 name text,                                   -- only when the chain's wording differs from the shared product name
 pack_qty numeric check (pack_qty > 0), pack_unit text check (pack_unit in ('kg', 'l')),
 tags jsonb,
 primary key (run_id, product_id)
);
-- Kashrut tags belong to the barcode itself, so they stay for every chain that sells it,
-- also after the chain that reported them stops listing the product.
create table if not exists price_v2.product_tags (
 scope text not null default '', code text not null, tag text not null, source_chain text not null,
 seen_at timestamptz not null default now(),
 primary key (scope, code, tag)
);
alter table price_v2.chain_items enable row level security;
alter table price_v2.product_tags enable row level security;
revoke all on price_v2.chain_items, price_v2.product_tags from public, anon, authenticated;
grant all on price_v2.chain_items, price_v2.product_tags to service_role;

create or replace function public.price_v2_load(p_run integer, p_table text, p_rows jsonb)
returns jsonb language plpgsql security invoker set search_path = '' set statement_timeout = '120s'
as $$
declare c text; n integer;
begin
 select chain_id into c from price_v2.runs where run_id = p_run and status = 'loading';
 if c is null then raise exception 'Run is not loading'; end if;
 if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) > 20000 then
   raise exception 'Invalid rows';
 end if;
 if p_table = 'stores' then
   insert into price_v2.stores(run_id, store_no, chain_id, sub_chain_id, store_id, name, sub_chain_name,
     city_code, address, zip, price_file, price_time, promo_file, promo_time, city, nationwide)
   select p_run, (x->>0)::smallint, c, x->>1, x->>2, nullif(x->>3,''), nullif(x->>4,''), nullif(x->>5,''),
     nullif(x->>6,''), nullif(x->>7,''), x->>8, (x->>9)::timestamp, x->>10, (x->>11)::timestamp,
     nullif(x->>12,''), coalesce((x->>13)::boolean, false)
   from jsonb_array_elements(p_rows) x;
 elsif p_table = 'products' then
   if exists (select 1 from jsonb_array_elements(p_rows) x
     where (x->>1) not in ('', c) or coalesce(x->>2,'') = '' or coalesce(x->>3,'') = '')
   then raise exception 'Invalid product'; end if;
   insert into price_v2.products(scope, code, name, manufacturer, unit_qty, unit_of_measure, quantity, is_weighted, name_chain)
   select x->>1, x->>2, x->>3, nullif(x->>4,''), nullif(x->>5,''), nullif(x->>6,''),
     (x->>7)::numeric, coalesce((x->>8)::boolean, false), c
   from jsonb_array_elements(p_rows) x
   on conflict (scope, code) do update set name = excluded.name, manufacturer = excluded.manufacturer,
     unit_qty = excluded.unit_qty, unit_of_measure = excluded.unit_of_measure,
     quantity = excluded.quantity, is_weighted = excluded.is_weighted
   where price_v2.products.name_chain = excluded.name_chain;
   insert into price_v2.run_products(run_id, idx, product_id)
   select p_run, (x->>0)::integer, p.product_id
   from jsonb_array_elements(p_rows) x
   join price_v2.products p on p.scope = x->>1 and p.code = x->>2;
 elsif p_table = 'chain_items' then
   insert into price_v2.chain_items(run_id, product_id, name, pack_qty, pack_unit, tags)
   select p_run, rp.product_id, nullif(nullif(x->>1, ''), p.name), (x->>2)::numeric, x->>3,
     case when jsonb_typeof(x->4) = 'object' then x->4 end
   from jsonb_array_elements(p_rows) x
   join price_v2.run_products rp on rp.run_id = p_run and rp.idx = (x->>0)::integer
   join price_v2.products p on p.product_id = rp.product_id;
 elsif p_table = 'product_tags' then
   if exists (select 1 from jsonb_array_elements(p_rows) x where (x->>0) not in ('', c))
   then raise exception 'Invalid tag scope'; end if;
   insert into price_v2.product_tags(scope, code, tag, source_chain)
   select distinct x->>0, x->>1, left(x->>2, 60), c
   from jsonb_array_elements(p_rows) x
   where coalesce(x->>1, '') <> '' and coalesce(x->>2, '') <> ''
   on conflict (scope, code, tag) do update set seen_at = now();
 elsif p_table = 'sets' then
   insert into price_v2.store_sets(run_id, set_no, bitmap, store_count)
   select p_run, (x->>0)::integer, decode(x->>1, 'hex'), (x->>2)::smallint
   from jsonb_array_elements(p_rows) x;
 elsif p_table = 'prices' then
   insert into price_v2.prices(run_id, product_id, set_no, price, unit_price)
   select p_run, rp.product_id, (x->>3)::integer, (x->>1)::numeric, (x->>2)::numeric
   from jsonb_array_elements(p_rows) x
   join price_v2.run_products rp on rp.run_id = p_run and rp.idx = (x->>0)::integer;
 elsif p_table = 'promotions' then
   insert into price_v2.promotions(run_id, pid_no, set_no, promotion_id, description, starts_at, ends_at, terms)
   select p_run, (x->>0)::integer, (x->>6)::integer, x->>1, coalesce(x->>2,''),
     (nullif(x->>3,'')::timestamp) at time zone 'Asia/Jerusalem',
     (nullif(x->>4,'')::timestamp) at time zone 'Asia/Jerusalem', x->5
   from jsonb_array_elements(p_rows) x;
 elsif p_table = 'item_attrs' then
   insert into price_v2.item_attrs(run_id, attr_no, attrs)
   select p_run, (x->>0)::integer, x->1 from jsonb_array_elements(p_rows) x;
 elsif p_table = 'promo_items' then
   insert into price_v2.promo_items(run_id, product_id, pid_no, group_id, attr_no, set_no)
   select p_run, rp.product_id, (x->>0)::integer, (x->>1)::smallint, (x->>3)::integer, (x->>4)::integer
   from jsonb_array_elements(p_rows) x
   join price_v2.run_products rp on rp.run_id = p_run and rp.idx = (x->>2)::integer;
 else raise exception 'Unknown table';
 end if;
 get diagnostics n = row_count;
 return jsonb_build_object('rows', n);
end $$;

create or replace function public.price_v2_finish(p_run integer, p_counts jsonb, p_summary jsonb)
returns jsonb language plpgsql security invoker set search_path = '' set statement_timeout = '120s'
as $$
declare c text; prev integer; actual jsonb; k text; before integer;
begin
 select chain_id into c from price_v2.runs where run_id = p_run and status = 'loading';
 if c is null then raise exception 'Run is not loading'; end if;
 perform pg_advisory_xact_lock(hashtextextended('price_v2:'||c, 0));
 actual := jsonb_build_object(
   'stores', (select count(*) from price_v2.stores where run_id = p_run),
   'products', (select count(*) from price_v2.run_products where run_id = p_run),
   'sets', (select count(*) from price_v2.store_sets where run_id = p_run),
   'prices', (select count(*) from price_v2.prices where run_id = p_run),
   'promotions', (select count(*) from price_v2.promotions where run_id = p_run),
   'item_attrs', (select count(*) from price_v2.item_attrs where run_id = p_run),
   'promo_items', (select count(*) from price_v2.promo_items where run_id = p_run),
   'chain_items', (select count(*) from price_v2.chain_items where run_id = p_run));
 for k in select jsonb_object_keys(actual) loop
   -- a count the importer did not send (older importer) is not checked
   if p_counts ? k and (p_counts->>k)::bigint is distinct from (actual->>k)::bigint then
     raise exception 'Row count mismatch for %', k;
   end if;
 end loop;
 if not (p_counts ? 'stores' and p_counts ? 'prices') then raise exception 'Counts missing'; end if;
 if (actual->>'stores')::int = 0 or (actual->>'prices')::int = 0 then raise exception 'Empty snapshot'; end if;
 select active_run into prev from price_v2.chains where chain_id = c;
 if prev is not null then
   select count(*) into before from price_v2.prices where run_id = prev;
   if (actual->>'prices')::int < before * 0.5 then raise exception 'Snapshot shrank by more than half'; end if;
   update price_v2.runs set status = 'replaced' where run_id = prev;
 end if;
 update price_v2.runs set status = 'active', finished_at = now(), summary = coalesce(p_summary, '{}'::jsonb)
 where run_id = p_run;
 update price_v2.chains set active_run = p_run, updated_at = now() where chain_id = c;
 return jsonb_build_object('status', 'active', 'run_id', p_run, 'rows', actual);
end $$;

create or replace function public.price_v2_cleanup(p_chain_id text, p_table text)
returns jsonb language plpgsql security invoker set search_path = '' set statement_timeout = '120s'
as $$
declare target text; n integer;
begin
 target := case p_table when 'stores' then 'stores' when 'sets' then 'store_sets' when 'prices' then 'prices'
   when 'promotions' then 'promotions' when 'item_attrs' then 'item_attrs' when 'promo_items' then 'promo_items'
   when 'chain_items' then 'chain_items' when 'run_products' then 'run_products'
   when 'products' then null when 'product_tags' then null else '?' end;
 if target = '?' then raise exception 'Unknown table'; end if;
 if target is null then return jsonb_build_object('rows', 0); end if;   -- shared across runs and kept
 execute format('delete from price_v2.%I t using price_v2.runs r
   where r.run_id = t.run_id and r.chain_id = $1
     and (r.status in (''replaced'',''failed'') or $2)', target)
 using p_chain_id, target = 'run_products' and not exists
   (select 1 from price_v2.runs where chain_id = p_chain_id and status = 'loading');
 get diagnostics n = row_count;
 return jsonb_build_object('rows', n);
end $$;

create or replace function public.price_v2_coverage()
returns jsonb language sql stable security definer set search_path = ''
as $$
with st as (
 select s.*, c.name chain_name, c.kind from price_v2.chains c
 join price_v2.stores s on s.run_id = c.active_run where s.price_file is not null
), lim as (select (now() at time zone 'Asia/Jerusalem') - interval '48 hours' t)
select jsonb_build_object(
 'chains', coalesce((select jsonb_agg(x order by x->>'name') from (
   select jsonb_build_object('chain_id', st.chain_id, 'name', max(st.chain_name), 'kind', max(st.kind), 'stores', count(*),
     'nationwide', bool_or(st.nationwide),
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
   'name', coalesce(s.name, 'סניף ' || s.store_id), 'city', s.city, 'address', s.address, 'nationwide', s.nationwide,
   'price_time', s.price_time, 'promo_time', s.promo_time,
   'stale', s.price_time < (now() at time zone 'Asia/Jerusalem') - interval '48 hours') x
 from price_v2.chains c join price_v2.stores s on s.run_id = c.active_run
 where s.price_file is not null
   and (coalesce(p_chain,'') = '' or s.chain_id = p_chain)
   and (coalesce(p_sub_chain,'') = '' or s.sub_chain_id = p_sub_chain)
   and (coalesce(p_city,'') = '' or s.city = p_city or s.nationwide)
 limit 1500) q;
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
 select c.active_run run_id, c.chain_id, c.name chain_name, c.kind from price_v2.chains c, args a
 where c.active_run is not null and (a.chain = '' or c.chain_id = a.chain)
), fst as materialized (
 select s.run_id, s.store_no, s.store_id, s.sub_chain_id, s.name, s.city, s.sub_chain_name, s.price_time, s.nationwide
 from price_v2.stores s join runs r using (run_id), args a
 where s.price_file is not null and (a.sub = '' or s.sub_chain_id = a.sub)
   and (a.store = '' or s.store_id = a.store)
   and (a.city = '' or s.city = a.city or s.nationwide)      -- a nationwide sale is offered in every city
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
        ((p.scope = '' and p.code = ltrim(a.q, '0'))
         or (case when a.q ~ '^#\d{1,9}$' then p.product_id = substr(a.q, 2)::integer else false end)
         or to_tsvector('simple', p.name) @@ (select query from tsq))))
   and exists (select 1 from price_v2.prices r join runs rn on rn.run_id = r.run_id
     where r.product_id = p.product_id
       and (not a.narrow or (r.run_id, r.set_no) in (select run_id, set_no from okset)))
   and (a.mode <> 'promotions' or p.product_id in (select product_id from promo_products))
 order by p.name, p.product_id
 limit (select lim + 1 from args) offset (select off from args)
), selected as (
 select * from matches order by name, product_id limit (select lim from args)
), price_groups as (
 select sel.product_id, rn.chain_id, rn.chain_name, rn.kind, r.run_id, r.set_no, r.price, r.unit_price, g.n, g.stores, g.subs, g.newest
 from selected sel
 join price_v2.prices r on r.product_id = sel.product_id
 join runs rn on rn.run_id = r.run_id
 join price_v2.store_sets ss on ss.run_id = r.run_id and ss.set_no = r.set_no
 cross join lateral (
   select count(*) n, max(f.price_time) newest,
     case when count(*) <= 12 then jsonb_agg(jsonb_build_object('store_id', f.store_id, 'sub_chain_id', f.sub_chain_id,
        'name', coalesce(f.name, 'סניף ' || f.store_id), 'city', f.city,
        'sub_chain', coalesce(f.sub_chain_name, f.sub_chain_id)) order by f.city nulls last, f.name) end stores,
     (select jsonb_agg(jsonb_build_object('sub_chain', q.nm, 'stores', q.n) order by q.n desc, q.nm)
        from (select coalesce(f2.sub_chain_name, f2.sub_chain_id) nm, count(*) n from fst f2
              where f2.run_id = r.run_id and get_bit(ss.bitmap, f2.store_no) = 1 group by 1) q) subs
   from fst f where f.run_id = r.run_id and get_bit(ss.bitmap, f.store_no) = 1) g
 where g.n > 0
), chain_prices as (
 select pg.product_id, pg.chain_id, min(pg.price) low,
   jsonb_build_object('chain_id', pg.chain_id, 'chain_name', max(pg.chain_name), 'kind', max(pg.kind),
     'min_price', min(pg.price), 'max_price', max(pg.price), 'price_time', max(pg.newest),
     'item_name', max(ci.name), 'pack_qty', max(ci.pack_qty), 'pack_unit', max(ci.pack_unit),
     'unit_price', case when max(ci.pack_qty) > 0 then round(min(pg.price) / max(ci.pack_qty), 2) end,
     'tags', (jsonb_agg(ci.tags) filter (where ci.tags is not null))->0,
     'prices', jsonb_agg(jsonb_build_object('price', pg.price, 'unit_price', pg.unit_price, 'store_count', pg.n,
        'sub_chains', pg.subs, 'stores', pg.stores, 'run_id', pg.run_id, 'set_no', pg.set_no) order by pg.price, pg.n desc)) data
 from price_groups pg
 left join price_v2.chain_items ci on ci.run_id = pg.run_id and ci.product_id = pg.product_id
 group by pg.product_id, pg.chain_id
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
   'kashrut', coalesce((select jsonb_agg(jsonb_build_object('tag', t.tag, 'source', sc.name) order by t.tag)
       from price_v2.product_tags t left join price_v2.chains sc on sc.chain_id = t.source_chain
       where t.scope = p.scope and t.code = p.code), '[]'::jsonb),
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
