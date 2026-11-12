-- Grouped price model (v2). Lives beside price_data; nothing existing is changed.
-- One product per barcode for all chains, one price row per distinct price,
-- store membership kept as numbered bitmaps ("store sets") shared by prices and promotions.
create schema if not exists price_v2;
revoke all on schema price_v2 from public, anon, authenticated;
grant usage on schema price_v2 to service_role;

create table price_v2.chains (
 chain_id text primary key, name text not null,
 active_run integer, updated_at timestamptz
);
create table price_v2.runs (
 run_id integer generated always as identity primary key,
 chain_id text not null references price_v2.chains,
 started_at timestamptz not null default now(), finished_at timestamptz,
 status text not null check (status in ('loading','active','replaced','failed')),
 summary jsonb not null default '{}'::jsonb
);
create index runs_chain_idx on price_v2.runs(chain_id);
-- scope '' = a retail barcode shared by every chain; otherwise the owning chain's id.
create table price_v2.products (
 product_id integer generated always as identity primary key,
 scope text not null default '', code text not null,
 name text not null, manufacturer text, unit_qty text, unit_of_measure text,
 quantity numeric, is_weighted boolean not null default false,
 name_chain text not null,
 unique (scope, code)
);
create index products_name_idx on price_v2.products using gin (to_tsvector('simple', name));
create table price_v2.run_products (
 run_id integer not null, idx integer not null, product_id integer not null,
 primary key (run_id, idx)
);
create table price_v2.stores (
 run_id integer not null, store_no smallint not null, chain_id text not null,
 sub_chain_id text not null, store_id text not null,
 name text, sub_chain_name text, city_code text, address text, zip text,
 price_file text, price_time timestamp, promo_file text, promo_time timestamp,
 primary key (run_id, store_no), unique (run_id, sub_chain_id, store_id)
);
create table price_v2.store_sets (
 run_id integer not null, set_no integer not null,
 bitmap bytea not null, store_count smallint not null,
 primary key (run_id, set_no)
);
create table price_v2.prices (
 run_id integer not null, product_id integer not null, set_no integer not null,
 price numeric not null check (price >= 0), unit_price numeric,
 primary key (run_id, product_id, set_no)
);
create table price_v2.promotions (
 run_id integer not null, pid_no integer not null, set_no integer not null,
 promotion_id text not null, description text not null default '',
 starts_at timestamptz, ends_at timestamptz,
 terms jsonb not null check (jsonb_typeof(terms) = 'object')
);
create index promotions_pid_idx on price_v2.promotions(run_id, pid_no);
create table price_v2.item_attrs (
 run_id integer not null, attr_no integer not null, attrs jsonb not null,
 primary key (run_id, attr_no)
);
create table price_v2.promo_items (
 run_id integer not null, product_id integer not null, pid_no integer not null,
 group_id smallint not null, attr_no integer not null, set_no integer not null
);
create index promo_items_product_idx on price_v2.promo_items(run_id, product_id);
create index promo_items_pid_idx on price_v2.promo_items(run_id, pid_no);

do $$ declare t text; begin
 foreach t in array array['chains','runs','products','run_products','stores','store_sets','prices','promotions','item_attrs','promo_items'] loop
   execute format('alter table price_v2.%I enable row level security', t);
 end loop;
end $$;
revoke all on all tables in schema price_v2 from public, anon, authenticated;
grant all on all tables in schema price_v2 to service_role;
grant usage, select on all sequences in schema price_v2 to service_role;

create function public.price_v2_begin(p_chain_id text, p_name text)
returns jsonb language plpgsql security invoker set search_path = '' set statement_timeout = '60s'
as $$
declare r integer;
begin
 if p_chain_id !~ '^\d{13}$' or coalesce(p_name,'') = '' then raise exception 'Invalid chain'; end if;
 perform pg_advisory_xact_lock(hashtextextended('price_v2:'||p_chain_id, 0));
 insert into price_v2.chains(chain_id, name) values (p_chain_id, p_name)
 on conflict (chain_id) do update set name = excluded.name;
 update price_v2.runs set status = 'failed', finished_at = now()
 where chain_id = p_chain_id and status = 'loading';
 insert into price_v2.runs(chain_id, status) values (p_chain_id, 'loading') returning run_id into r;
 return jsonb_build_object('run_id', r);
end $$;

create function public.price_v2_load(p_run integer, p_table text, p_rows jsonb)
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
     city_code, address, zip, price_file, price_time, promo_file, promo_time)
   select p_run, (x->>0)::smallint, c, x->>1, x->>2, nullif(x->>3,''), nullif(x->>4,''), nullif(x->>5,''),
     nullif(x->>6,''), nullif(x->>7,''), x->>8, (x->>9)::timestamp, x->>10, (x->>11)::timestamp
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
   where price_v2.products.name_chain = excluded.name_chain;   -- the first chain keeps naming a shared barcode
   insert into price_v2.run_products(run_id, idx, product_id)
   select p_run, (x->>0)::integer, p.product_id
   from jsonb_array_elements(p_rows) x
   join price_v2.products p on p.scope = x->>1 and p.code = x->>2;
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

create function public.price_v2_finish(p_run integer, p_counts jsonb, p_summary jsonb)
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
   'promo_items', (select count(*) from price_v2.promo_items where run_id = p_run));
 for k in select jsonb_object_keys(actual) loop
   if (p_counts->>k)::bigint is distinct from (actual->>k)::bigint then
     raise exception 'Row count mismatch for %', k;
   end if;
 end loop;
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

create function public.price_v2_cleanup(p_chain_id text, p_table text)
returns jsonb language plpgsql security invoker set search_path = '' set statement_timeout = '120s'
as $$
declare target text; n integer;
begin
 target := case p_table when 'stores' then 'stores' when 'sets' then 'store_sets' when 'prices' then 'prices'
   when 'promotions' then 'promotions' when 'item_attrs' then 'item_attrs' when 'promo_items' then 'promo_items'
   when 'run_products' then 'run_products' when 'products' then null else '?' end;
 if target = '?' then raise exception 'Unknown table'; end if;
 if target is null then return jsonb_build_object('rows', 0); end if;   -- products are shared and kept
 execute format('delete from price_v2.%I t using price_v2.runs r
   where r.run_id = t.run_id and r.chain_id = $1
     and (r.status in (''replaced'',''failed'') or $2)', target)
 using p_chain_id, target = 'run_products' and not exists
   (select 1 from price_v2.runs where chain_id = p_chain_id and status = 'loading');
 get diagnostics n = row_count;
 return jsonb_build_object('rows', n);
end $$;

revoke all on function public.price_v2_begin(text,text), public.price_v2_load(integer,text,jsonb),
 public.price_v2_finish(integer,jsonb,jsonb), public.price_v2_cleanup(text,text) from public, anon, authenticated;
grant execute on function public.price_v2_begin(text,text), public.price_v2_load(integer,text,jsonb),
 public.price_v2_finish(integer,jsonb,jsonb), public.price_v2_cleanup(text,text) to service_role;
