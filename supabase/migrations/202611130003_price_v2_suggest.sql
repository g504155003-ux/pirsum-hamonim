-- Search-box suggestions, and selecting one exact product in the catalog with a "#<product_id>" query.
create or replace function public.price_v2_suggest(p_query text default '', p_limit integer default 12)
returns jsonb language sql stable security definer set search_path = ''
as $$
with args as (
 select btrim(left(coalesce(p_query,''),100)) q, least(greatest(coalesce(p_limit,12),1),20) lim
), tsq as (
 select to_tsquery('simple', string_agg(w || ':*', ' & ')) query
 from args a, regexp_split_to_table(regexp_replace(a.q, '[^0-9A-Za-zא-ת]+', ' ', 'g'), ' ') w
 where w <> ''
), runs as materialized (
 select active_run run_id from price_v2.chains where active_run is not null
), hits as (
 select p.product_id, p.name, p.scope, p.code, p.manufacturer,
   (select min(r.price) from price_v2.prices r where r.product_id = p.product_id and r.run_id in (select run_id from runs)) min_price
 from price_v2.products p, args a
 where length(a.q) >= 3 and (select query from tsq) is not null
   and ((p.scope = '' and a.q ~ '^\d{8,14}$' and p.code = ltrim(a.q, '0'))
        or to_tsvector('simple', p.name) @@ (select query from tsq))
   and exists (select 1 from price_v2.prices r where r.product_id = p.product_id and r.run_id in (select run_id from runs))
 order by (p.name like a.q || '%') desc, length(p.name), p.name, p.product_id
 limit (select lim from args)
)
select jsonb_build_object('suggestions', coalesce(jsonb_agg(jsonb_build_object(
  'product_id', product_id, 'product_name', name,
  'barcode', case when scope = '' then code else split_part(code, ':', 2) end,
  'manufacturer', manufacturer, 'min_price', min_price)
  order by (name like (select q from args) || '%') desc, length(name), name, product_id), '[]'::jsonb))
from hits;
$$;
revoke all on function public.price_v2_suggest(text, integer) from public;
grant execute on function public.price_v2_suggest(text, integer) to anon, authenticated, service_role;

do $do$
declare src text; old text := '((p.scope = '''' and p.code = ltrim(a.q, ''0'')) or';
begin
 select pg_get_functiondef('public.price_v2_catalog(text,text,text,text,text,text,integer,integer)'::regprocedure) into src;
 if position('a.q ~ ''^#' in src) = 0 then
   if position(old in src) = 0 then raise exception 'catalog source changed; patch not applied'; end if;
   src := replace(src, old,
     '((p.scope = '''' and p.code = ltrim(a.q, ''0'')) or (case when a.q ~ ''^#\d{1,9}$'' then p.product_id = substr(a.q, 2)::integer else false end) or');
   execute src;
 end if;
end $do$;
