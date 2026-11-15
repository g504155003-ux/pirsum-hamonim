-- Exact filter-aware product count for the infinite-scrolling price comparison page.
CREATE OR REPLACE FUNCTION public.price_v2_total(p_query text DEFAULT ''::text, p_mode text DEFAULT 'search'::text, p_chain text DEFAULT ''::text, p_sub_chain text DEFAULT ''::text, p_store text DEFAULT ''::text, p_city text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with args as (
  select btrim(coalesce(p_query,'')) q, coalesce(p_mode,'search') mode,
    coalesce(p_chain,'') chain, coalesce(p_sub_chain,'') sub,
    coalesce(p_store,'') store, coalesce(p_city,'') city,
    (coalesce(p_sub_chain,'') <> '' or coalesce(p_store,'') <> '' or coalesce(p_city,'') <> '') narrow
), tsq as (
  select to_tsquery('simple', string_agg(
    case when w ~ '^[א-ת]{4,}$' then left(w, length(w)-1) else w end || ':*', ' & '
  )) query
  from args a, regexp_split_to_table(
    regexp_replace(left(a.q,100), '[^0-9A-Za-zא-ת]+', ' ', 'g'), ' '
  ) w
  where w <> ''
), runs as materialized (
  select c.active_run run_id, c.chain_id
  from price_v2.chains c where c.active_run is not null
), picked_stores as materialized (
  select s.run_id, s.store_no
  from price_v2.stores s join runs r using (run_id), args a
  where s.price_file is not null
    and (a.city = '' or s.city = a.city or s.nationwide)
    and (a.chain = '' or s.chain_id = a.chain)
    and (a.sub = '' or coalesce(s.sub_chain_name,s.sub_chain_id) = a.sub)
    and (a.store = '' or s.store_id = a.store)
), okset as materialized (
  select ss.run_id, ss.set_no from price_v2.store_sets ss
  join runs r using (run_id), args a
  where a.narrow and (a.chain = '' or r.chain_id = a.chain)
    and exists (
      select 1 from picked_stores s
      where s.run_id = ss.run_id and get_bit(ss.bitmap, s.store_no) = 1
    )
), promo_products as materialized (
  select distinct i.product_id from price_v2.promo_items i
  join runs r using (run_id)
  join price_v2.promotions m on m.run_id = i.run_id and m.pid_no = i.pid_no, args a
  where a.mode = 'promotions'
    and (a.chain = '' or r.chain_id = a.chain)
    and coalesce(m.terms->>'AdditionalIsCoupon','0') <> '1'
    and coalesce(m.starts_at,'-infinity') <= now()
    and coalesce(m.ends_at,'infinity') > now()
    and (not a.narrow or (i.run_id,i.set_no) in (select run_id,set_no from okset))
)
select jsonb_build_object('total',count(*),'source','supabase-v2')
from price_v2.products p, args a
where (
  (a.q = '' and a.mode <> 'search')
  or (length(a.q) between 2 and 100 and (
    (p.scope = '' and p.code = ltrim(a.q, '0'))
    or (a.q ~ '^#[0-9]{1,9}$' and p.product_id = substr(a.q,2)::integer)
    or to_tsvector('simple',p.name) @@ (select query from tsq)
  ))
)
and exists (
  select 1 from price_v2.prices pr
  join runs r on r.run_id = pr.run_id
  where pr.product_id = p.product_id
    and (a.chain = '' or r.chain_id = a.chain)
    and (not a.narrow or (pr.run_id,pr.set_no) in (select run_id,set_no from okset))
)
and (a.mode <> 'promotions' or p.product_id in (select product_id from promo_products));
$function$


REVOKE ALL ON FUNCTION public.price_v2_total(text,text,text,text,text,text) FROM public;
GRANT EXECUTE ON FUNCTION public.price_v2_total(text,text,text,text,text,text) TO anon, authenticated, service_role;
