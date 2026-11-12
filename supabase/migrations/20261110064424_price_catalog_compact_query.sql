
create or replace function public.price_catalog(p_query text default '',p_mode text default 'search',
 p_sub_chain text default '',p_branch text default '',p_limit integer default 20,p_offset integer default 0)
returns jsonb language sql stable security definer set search_path=''
as $$
with args as (
 select btrim(coalesce(p_query,'')) q,coalesce(p_mode,'search') mode,
 coalesce(p_sub_chain,'') sub,coalesce(p_branch,'') branch,
 least(greatest(coalesce(p_limit,20),1),40) lim,
 least(greatest(coalesce(p_offset,0),0),100000) off
), active_codes as materialized (
 select distinct m.chain_id,code from price_data.promotions m,args a,
 jsonb_array_elements_text(m.item_codes) code
 where a.mode='promotions' and m.starts_at<=now() and m.ends_at>now()
 and (a.sub='' or m.sub_chain_id=a.sub) and (a.branch='' or m.branch_id=a.branch)
), matches as materialized (
 select p.* from price_data.products p,args a
 where a.mode in ('search','promotions','branch') and length(a.q)<=100
 and (a.q='' and a.mode<>'search' or length(a.q)>=2 and
 (p.item_code=a.q or to_tsvector('simple',p.name) @@ plainto_tsquery('simple',a.q)))
 and exists(select 1 from price_data.prices r where r.chain_id=p.chain_id
 and r.item_code=p.item_code and r.item_type=p.item_type
 and (a.sub='' or r.sub_chain_id=a.sub) and (a.branch='' or r.branch_id=a.branch))
 and (a.mode<>'promotions' or (p.chain_id,p.item_code) in (select chain_id,code from active_codes))
 order by p.name,p.chain_id,p.item_code,p.item_type
 limit(select lim+1 from args) offset(select off from args)
), selected as (
 select * from matches order by name,chain_id,item_code,item_type limit(select lim from args)
), relevant_promos as materialized (
 select m.chain_id,m.sub_chain_id,m.branch_id,m.description,m.starts_at,m.ends_at,m.file_name,
 m.terms-'Groups'-'PromotionID'-'PromotionUpdateTime' conditions,
 md5((m.terms-'PromotionID'-'PromotionUpdateTime')::text) offer_key,
 m.terms->'Groups'->'Group' groups
 from price_data.promotions m,args a where m.starts_at<=now() and m.ends_at>now()
 and (a.sub='' or m.sub_chain_id=a.sub) and (a.branch='' or m.branch_id=a.branch)
 and exists(select 1 from selected p where p.chain_id=m.chain_id and m.item_codes ? p.item_code)
), compact_items as materialized (
 select m.chain_id,m.sub_chain_id,m.branch_id,m.description,m.starts_at,m.ends_at,m.file_name,
 m.conditions,m.offer_key,it->>'ItemCode' item_code,it->>'ItemType' item_type,
 (grp-'PromotionItems') || jsonb_build_object('matching_items',jsonb_build_array(it),
 'eligible_item_count',jsonb_array_length(grp->'PromotionItems'->'PromotionItem'),
 'total_groups',jsonb_array_length(m.groups)) rules
 from relevant_promos m cross join lateral jsonb_array_elements(m.groups) grp
 cross join lateral jsonb_array_elements(grp->'PromotionItems'->'PromotionItem') it
 where exists(select 1 from selected p where p.chain_id=m.chain_id and p.item_code=it->>'ItemCode' and p.item_type=it->>'ItemType')
), compact_offers as (
 select chain_id,sub_chain_id,branch_id,description,starts_at,ends_at,file_name,conditions,offer_key,
 item_code,item_type,jsonb_agg(rules order by rules::text) groups
 from compact_items group by chain_id,sub_chain_id,branch_id,description,starts_at,ends_at,file_name,conditions,offer_key,item_code,item_type
), products as (
 select p.name,p.chain_id,p.item_code,p.item_type,
 jsonb_build_object('barcode',p.item_code,'item_type',p.item_type,'chain_id',p.chain_id,
 'product_name',p.name,'unit_of_measure',p.unit_of_measure,'is_weighted',p.is_weighted,
 'prices',prices.data,'offers',offers.data) product
 from selected p
 cross join lateral (
 select coalesce(jsonb_agg(jsonb_build_object('branch_id',r.branch_id,'branch_name',b.name,
 'city',b.city,'sub_chain_id',r.sub_chain_id,'sub_chain',b.sub_chain_name,'price',r.price,
 'unit_price',r.unit_price,'unit_of_measure',p.unit_of_measure,
 'snapshot_time',f.source_time,'stale',f.source_time<(now() at time zone 'Asia/Jerusalem')-interval '48 hours')
 order by r.price,b.name),'[]'::jsonb) data
 from price_data.prices r join price_data.branches b using(chain_id,sub_chain_id,branch_id)
 join price_data.source_files f on f.chain_id=r.chain_id and f.file_name=r.file_name,args a
 where r.chain_id=p.chain_id and r.item_code=p.item_code and r.item_type=p.item_type
 and (a.sub='' or r.sub_chain_id=a.sub) and (a.branch='' or r.branch_id=a.branch)
 ) prices
 cross join lateral (
 select coalesce(jsonb_agg(jsonb_build_object('description',g.description,'starts_at',g.starts_at,
 'ends_at',g.ends_at,'conditions',g.conditions,'groups',g.groups,'branches',g.branches)
 order by g.ends_at,g.description),'[]'::jsonb) data
 from (
 select m.description,m.starts_at,m.ends_at,
 m.conditions,m.groups,
 jsonb_agg(jsonb_build_object('branch_id',m.branch_id,'sub_chain_id',m.sub_chain_id,
 'name',b.name,'city',b.city,'sub_chain',b.sub_chain_name,'snapshot_time',f.source_time,
 'stale',f.source_time<(now() at time zone 'Asia/Jerusalem')-interval '48 hours')
 order by b.name) branches
 from compact_offers m
 join price_data.branches b using(chain_id,sub_chain_id,branch_id)
 join price_data.source_files f on f.chain_id=m.chain_id and f.file_name=m.file_name,args a
 where m.chain_id=p.chain_id and m.item_code=p.item_code and m.item_type=p.item_type and m.starts_at<=now() and m.ends_at>now()
 and (a.sub='' or m.sub_chain_id=a.sub) and (a.branch='' or m.branch_id=a.branch)
 group by m.description,m.starts_at,m.ends_at,m.offer_key,m.conditions,m.groups
 ) g
 ) offers
)
select jsonb_build_object('results',coalesce((select jsonb_agg(product order by name,chain_id,item_code,item_type) from products),'[]'::jsonb),
 'has_more',(select count(*) from matches)>(select lim from args),'limit',(select lim from args),
 'offset',(select off from args),'source','supabase');
$$;
revoke all on function public.price_catalog(text,text,text,text,integer,integer) from public;
grant execute on function public.price_catalog(text,text,text,text,integer,integer) to anon,authenticated,service_role;

