
create function public.price_search(p_query text,p_limit integer default 20,p_offset integer default 0)
returns jsonb language sql stable security definer set search_path=''
as $$
with args as (
 select btrim(coalesce(p_query,'')) q, least(greatest(coalesce(p_limit,20),1),50) lim,
 least(greatest(coalesce(p_offset,0),0),100000) off
),
matches as (
 select p.* from price_data.products p,args a
 where length(a.q) between 2 and 100
 and (p.item_code=a.q or to_tsvector('simple',p.name) @@ plainto_tsquery('simple',a.q))
 and exists(select 1 from price_data.prices r where r.chain_id=p.chain_id and r.item_code=p.item_code and r.item_type=p.item_type)
 order by p.name,p.chain_id,p.item_code,p.item_type
 limit (select lim+1 from args) offset (select off from args)
), selected as (
 select * from matches order by name,chain_id,item_code,item_type limit(select lim from args)
), products as (
 select p.name,p.chain_id,p.item_code,p.item_type,
 jsonb_build_object('barcode',p.item_code,'item_type',p.item_type,'chain_id',p.chain_id,'product_name',p.name,
 'unit_of_measure',p.unit_of_measure,'unit_qty',p.unit_qty,'is_weighted',p.is_weighted,
 'min_price',a.min_price,'max_price',a.max_price,'prices',a.prices) product
 from selected p cross join lateral (
   select min(r.price) min_price,max(r.price) max_price,
   jsonb_agg(jsonb_build_object('branch_id',r.branch_id,'branch_name',b.name,'city',b.city,
    'chain_id',r.chain_id,'sub_chain',coalesce(b.sub_chain_name,b.sub_chain_id),
    'price',r.price,'unit_price',r.unit_price,'unit_of_measure',p.unit_of_measure,
    'price_update_date',r.source_updated_at,'snapshot_time',f.source_time,
    'stale',f.source_time < (now() at time zone 'Asia/Jerusalem')-interval '48 hours')
    order by r.price,r.branch_id) prices
   from price_data.prices r
   join price_data.branches b using(chain_id,sub_chain_id,branch_id)
   join price_data.source_files f on f.chain_id=r.chain_id and f.file_name=r.file_name
   where r.chain_id=p.chain_id and r.item_code=p.item_code and r.item_type=p.item_type
 ) a
)
select jsonb_build_object(
 'results',coalesce((select jsonb_agg(product order by name,chain_id,item_code,item_type) from products),'[]'::jsonb),
 'has_more',(select count(*) from matches)>(select lim from args),
 'limit',(select lim from args),'offset',(select off from args),
 'source','supabase','coverage','pilot'
);
$$;
revoke all on function public.price_search(text,integer,integer) from public;
grant execute on function public.price_search(text,integer,integer) to anon,authenticated,service_role;
