-- Search also finds close word forms: a Hebrew word of 4+ letters matches by all but its last letter
-- ("גבינת" also finds "גבינה"); products matching the words as typed come first.
do $do$
declare
  def text := pg_get_functiondef('public.price_v2_catalog(text,text,text,text,text,text,integer,integer)'::regprocedure);
  pairs text[][] := array[
    [$q$select to_tsquery('simple', string_agg(w || ':*', ' & ')) query$q$, $q$select to_tsquery('simple', string_agg(w || ':*', ' & ')) strict, to_tsquery('simple', string_agg(case when w ~ '^[א-ת]{4,}$' then left(w, length(w) - 1) else w end || ':*', ' & ')) query$q$],
    [$q$select p.product_id, p.name from price_v2.products p, args a$q$, $q$select p.product_id, p.name, coalesce(to_tsvector('simple', p.name) @@ (select strict from tsq), true) exact from price_v2.products p, args a$q$],
    [$q$order by p.name, p.product_id$q$, $q$order by 3 desc, p.name, p.product_id$q$],
    [$q$select * from matches order by name, product_id limit$q$, $q$select * from matches order by exact desc, name, product_id limit$q$],
    [$q$select sel.name, sel.product_id, jsonb_build_object($q$, $q$select sel.name, sel.exact, sel.product_id, jsonb_build_object($q$],
    [$q$jsonb_agg(product order by name, product_id)$q$, $q$jsonb_agg(product order by exact desc, name, product_id)$q$]
  ];
  i int;
begin
  for i in 1 .. array_length(pairs, 1) loop
    if position(pairs[i][1] in def) = 0 then raise exception 'fragment % not found', i; end if;
    def := replace(def, pairs[i][1], pairs[i][2]);
  end loop;
  execute def;
end
$do$;

create or replace function public.price_v2_suggest(p_query text default ''::text, p_limit integer default 12)
 returns jsonb language sql stable security definer set search_path to ''
as $function$
with args as (
 select btrim(left(coalesce(p_query,''),100)) q, least(greatest(coalesce(p_limit,12),1),20) lim
), tsq as (
 select to_tsquery('simple', string_agg(w || ':*', ' & ')) strict,
   to_tsquery('simple', string_agg(case when w ~ '^[א-ת]{4,}$' then left(w, length(w) - 1) else w end || ':*', ' & ')) query
 from args a, regexp_split_to_table(regexp_replace(a.q, '[^0-9A-Za-zא-ת]+', ' ', 'g'), ' ') w
 where w <> ''
), runs as materialized (
 select active_run run_id from price_v2.chains where active_run is not null
), hits as (
 select p.product_id, p.name, p.scope, p.code, p.manufacturer,
   to_tsvector('simple', p.name) @@ (select strict from tsq) exact,
   (select min(r.price) from price_v2.prices r where r.product_id = p.product_id and r.run_id in (select run_id from runs)) min_price
 from price_v2.products p, args a
 where length(a.q) >= 3 and (select query from tsq) is not null
   and ((p.scope = '' and a.q ~ '^\d{8,14}$' and p.code = ltrim(a.q, '0'))
        or to_tsvector('simple', p.name) @@ (select query from tsq))
   and exists (select 1 from price_v2.prices r where r.product_id = p.product_id and r.run_id in (select run_id from runs))
 order by 6 desc, (p.name like a.q || '%') desc, length(p.name), p.name, p.product_id
 limit (select lim from args)
)
select jsonb_build_object('suggestions', coalesce(jsonb_agg(jsonb_build_object(
  'product_id', product_id, 'product_name', name,
  'barcode', case when scope = '' then code else split_part(code, ':', 2) end,
  'manufacturer', manufacturer, 'min_price', min_price)
  order by exact desc, (name like (select q from args) || '%') desc, length(name), name, product_id), '[]'::jsonb))
from hits;
$function$;
