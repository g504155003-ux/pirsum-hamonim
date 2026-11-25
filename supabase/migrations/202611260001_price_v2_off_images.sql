-- Product pictures from Open Food Facts (free to show, with credit), by shared barcode.
create table if not exists price_v2.product_images (
  code text primary key,           -- products.code of scope '' (barcode without leading zeros)
  url text not null,
  source text not null default 'off',
  seen_at timestamptz not null default now()
);
grant all on price_v2.product_images to service_role;

create or replace function public.price_v2_image_codes()
returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('codes', coalesce(jsonb_agg(code), '[]'::jsonb)) from price_v2.products where scope = '' and code ~ '^\d{6,14}$';
$$;

create or replace function public.price_v2_images_load(p_rows jsonb, p_stamp timestamptz)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare n integer;
begin
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 20000 then raise exception 'bad rows'; end if;
  insert into price_v2.product_images (code, url, source, seen_at)
  select ltrim(x->>0, '0'), x->>1, 'off', p_stamp from jsonb_array_elements(p_rows) x
  where x->>0 ~ '^\d{6,14}$' and x->>1 ~ '^https://images\.openfoodfacts\.org/images/products/[0-9/]+/[A-Za-z0-9_.-]+\.(jpg|png)$'
  on conflict (code) do update set url = excluded.url, seen_at = excluded.seen_at;
  get diagnostics n = row_count;
  return jsonb_build_object('loaded', n);
end $$;

create or replace function public.price_v2_images_finish(p_stamp timestamptz)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare n integer;
begin
  delete from price_v2.product_images where source = 'off' and seen_at < p_stamp;
  get diagnostics n = row_count;
  return jsonb_build_object('removed', n, 'total', (select count(*) from price_v2.product_images));
end $$;
revoke all on function public.price_v2_image_codes(), public.price_v2_images_load(jsonb, timestamptz), public.price_v2_images_finish(timestamptz) from public, anon, authenticated;
grant execute on function public.price_v2_image_codes(), public.price_v2_images_load(jsonb, timestamptz), public.price_v2_images_finish(timestamptz) to service_role;

create or replace function public.price_v2_site_settings()
returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object(
    'rami_levy_images', coalesce((select value from price_v2.settings where key = 'rami_levy_images'), 'on') <> 'off',
    'off_images', coalesce((select value from price_v2.settings where key = 'off_images'), 'on') <> 'off');
$$;
do $do$
declare d text := pg_get_functiondef('public.price_v2_admin_set_setting(text,text,boolean)'::regprocedure);
begin
  execute replace(d, $a$p_key not in ('rami_levy_images')$a$, $a$p_key not in ('rami_levy_images', 'off_images')$a$);
end $do$;

do $do$
declare d text := pg_get_functiondef('public.price_v2_catalog(text,text,text,text,text,text,integer,integer,text,text)'::regprocedure);
begin
  execute replace(d, $a$'shared_barcode', p.scope = '',$a$,
    $a$'shared_barcode', p.scope = '', 'image_url', (select i.url from price_v2.product_images i where p.scope = '' and i.code = p.code),$a$);
end $do$;
