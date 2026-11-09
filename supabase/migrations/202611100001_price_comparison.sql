
create schema if not exists price_data;
revoke all on schema price_data from public, anon, authenticated;
grant usage on schema price_data to service_role;

create table price_data.branches (
 chain_id text not null, sub_chain_id text not null, branch_id text not null,
 name text not null, city text, address text, sub_chain_name text,
 primary key(chain_id,sub_chain_id,branch_id)
);
create table price_data.products (
 chain_id text not null, item_code text not null, item_type text not null,
 name text not null, manufacturer text, unit_qty text, unit_of_measure text,
 quantity numeric, is_weighted boolean not null default false,
 primary key(chain_id,item_code,item_type)
);
create index products_search_idx on price_data.products using gin
 (to_tsvector('simple', name));
create table price_data.source_files (
 chain_id text not null, sub_chain_id text not null, branch_id text not null,
 kind text not null check (kind in ('PriceFull','PromoFull')),
 file_name text not null, source_time timestamp not null,
 sha256 text not null check(sha256 ~ '^[a-f0-9]{64}$'),
 row_count integer not null check(row_count >= 0),
 imported_at timestamptz not null default now(),
 primary key(chain_id,file_name),
 foreign key(chain_id,sub_chain_id,branch_id) references price_data.branches
);
create index source_files_latest_idx on price_data.source_files(chain_id,sub_chain_id,branch_id,kind,source_time desc);
create table price_data.prices (
 chain_id text not null, sub_chain_id text not null, branch_id text not null,
 item_code text not null, item_type text not null,
 price numeric(14,4) not null check(price>=0),
 unit_price numeric(14,4), source_updated_at timestamp,
 file_name text not null,
 primary key(chain_id,sub_chain_id,branch_id,item_code,item_type),
 foreign key(chain_id,sub_chain_id,branch_id) references price_data.branches,
 foreign key(chain_id,item_code,item_type) references price_data.products,
 foreign key(chain_id,file_name) references price_data.source_files deferrable initially deferred
);
create index prices_product_idx on price_data.prices(chain_id,item_code,item_type,price);
create index prices_file_idx on price_data.prices(chain_id,file_name);
create table price_data.promotions (
 chain_id text not null, sub_chain_id text not null, branch_id text not null,
 promotion_id text not null, description text not null,
 starts_at timestamptz not null, ends_at timestamptz not null,
 terms jsonb not null check(jsonb_typeof(terms)='object'),
 item_codes jsonb not null check(jsonb_typeof(item_codes)='array'),
 file_name text not null,
 primary key(chain_id,sub_chain_id,branch_id,promotion_id),
 check(ends_at>=starts_at),
 foreign key(chain_id,sub_chain_id,branch_id) references price_data.branches,
 foreign key(chain_id,file_name) references price_data.source_files deferrable initially deferred
);
create index promotions_dates_idx on price_data.promotions(ends_at,starts_at);
create index promotions_items_idx on price_data.promotions using gin(item_codes);
create index promotions_file_idx on price_data.promotions(chain_id,file_name);
create table price_data.import_runs (
 id bigint generated always as identity primary key,
 started_at timestamptz not null default now(), finished_at timestamptz,
 status text not null check(status in ('running','success','failed')),
 summary jsonb not null default '{}'::jsonb
);
alter table price_data.branches enable row level security;
alter table price_data.products enable row level security;
alter table price_data.source_files enable row level security;
alter table price_data.prices enable row level security;
alter table price_data.promotions enable row level security;
alter table price_data.import_runs enable row level security;
revoke all on all tables in schema price_data from public, anon, authenticated;
grant all on all tables in schema price_data to service_role;
grant usage,select on all sequences in schema price_data to service_role;

create function public.price_import_full(
 p_meta jsonb, p_rows jsonb
) returns jsonb language plpgsql security invoker set search_path=''
as $$
declare
 c text := p_meta->>'chain_id'; s text := p_meta->>'sub_chain_id';
 b text := p_meta->>'branch_id'; k text := p_meta->>'kind';
 f text := p_meta->>'file_name'; t timestamp := (p_meta->>'source_time')::timestamp;
 h text := p_meta->>'sha256'; n integer; prev_hash text; latest timestamp;
begin
 if c is null or s is null or b is null or f is null or t is null or h is null
 or k is null or k not in ('PriceFull','PromoFull')
 or jsonb_typeof(p_rows) is distinct from 'array' then
   raise exception 'Invalid snapshot metadata';
 end if;
 if f <> k || c || '-' || s || '-' || b || '-' || to_char(t,'YYYYMMDD-HH24MISS') || '.gz'
 then raise exception 'Filename does not match branch/type/time'; end if;
 if t > (now() at time zone 'Asia/Jerusalem') + interval '1 hour'
 then raise exception 'Future snapshot rejected'; end if;
 n := jsonb_array_length(p_rows);
 if n > 50000 or (k='PriceFull' and n=0) then raise exception 'Invalid row count'; end if;
 if (p_meta->>'row_count')::integer is distinct from n then raise exception 'Row count mismatch'; end if;
 perform pg_advisory_xact_lock(hashtextextended(c||':'||s||':'||b||':'||k,0));
 select sha256 into prev_hash from price_data.source_files where chain_id=c and file_name=f;
 if found then
   if prev_hash<>h then raise exception 'Previously imported filename changed content'; end if;
   return jsonb_build_object('status','unchanged','rows',n);
 end if;
 select max(source_time) into latest from price_data.source_files
 where chain_id=c and sub_chain_id=s and branch_id=b and kind=k;
 if latest is not null and t<=latest then raise exception 'Older snapshot rejected'; end if;
 if not exists(select 1 from price_data.branches where chain_id=c and sub_chain_id=s and branch_id=b)
 then raise exception 'Unknown branch'; end if;
 insert into price_data.source_files(chain_id,sub_chain_id,branch_id,kind,file_name,source_time,sha256,row_count)
 values(c,s,b,k,f,t,h,n);
 if k='PriceFull' then
   if exists(select 1 from jsonb_array_elements(p_rows) x
     where nullif(x->>'item_code','') is null or nullif(x->>'item_type','') is null
       or nullif(x->>'name','') is null or (x->>'price')::numeric is null)
   then raise exception 'Invalid product'; end if;
   insert into price_data.products(chain_id,item_code,item_type,name,manufacturer,unit_qty,unit_of_measure,quantity,is_weighted)
   select c,x->>'item_code',x->>'item_type',x->>'name',x->>'manufacturer',x->>'unit_qty',x->>'unit_of_measure',
     (x->>'quantity')::numeric,coalesce((x->>'is_weighted')::boolean,false)
   from jsonb_array_elements(p_rows) x
   on conflict(chain_id,item_code,item_type) do update set name=excluded.name,
    manufacturer=excluded.manufacturer,unit_qty=excluded.unit_qty,unit_of_measure=excluded.unit_of_measure,
    quantity=excluded.quantity,is_weighted=excluded.is_weighted;
   delete from price_data.prices where chain_id=c and sub_chain_id=s and branch_id=b;
   insert into price_data.prices(chain_id,sub_chain_id,branch_id,item_code,item_type,price,unit_price,source_updated_at,file_name)
   select c,s,b,x->>'item_code',x->>'item_type',(x->>'price')::numeric,(x->>'unit_price')::numeric,
    (x->>'source_updated_at')::timestamp,f from jsonb_array_elements(p_rows) x;
 else
   delete from price_data.promotions where chain_id=c and sub_chain_id=s and branch_id=b;
   insert into price_data.promotions(chain_id,sub_chain_id,branch_id,promotion_id,description,starts_at,ends_at,terms,item_codes,file_name)
   select c,s,b,x->>'promotion_id',x->>'description',(x->>'starts_at')::timestamptz,
   (x->>'ends_at')::timestamptz,x->'terms',x->'item_codes',f from jsonb_array_elements(p_rows) x;
 end if;
 return jsonb_build_object('status','imported','rows',n,'file_name',f);
end $$;
revoke all on function public.price_import_full(jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.price_import_full(jsonb,jsonb) to service_role;
