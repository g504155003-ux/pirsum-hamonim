-- Similar products: the same product by other makers and sizes (same first two name words),
-- and alternatives of the same kind (same first word, same category). Sorted by price per litre / kilo.

create or replace function price_v2.sim_words(p_name text) returns text[] language sql immutable parallel safe set search_path to '' as $$
  select coalesce((array_agg(w order by o))[1:2], '{}') from (
    select w, o from regexp_split_to_table(regexp_replace(lower(coalesce(p_name, '')), '[^0-9a-zא-ת%]+', ' ', 'g'), ' ') with ordinality t(w, o)
    where length(w) >= 2 and w !~ '[0-9%]'
      and w not in ('ליטר','ליט','מל','גרם','גר','קג','יח','יחידות','יחידה','מארז','חבילה','בקבוק','פחית','של','עם','ללא','בטעם','טעם','חדש','מבצע','גדול','קטן','ארוז','אריזה','אריזת','משפחתי','פרימיום')
  ) x
$$;

create or replace function price_v2.sim_core(p_name text) returns text language sql immutable parallel safe set search_path to '' as $$
  select w[1] || coalesce(' ' || w[2], '') from (select price_v2.sim_words(p_name) w) x
$$;

alter table price_v2.products
  add column if not exists sim_core text generated always as (price_v2.sim_core(name)) stored,
  add column if not exists sim_head text generated always as ((price_v2.sim_words(name))[1]) stored;
create index if not exists products_sim_core on price_v2.products (sim_core) where merge_group is null and sim_core is not null;
create index if not exists products_sim_head on price_v2.products (sim_head) where merge_group is null and sim_head is not null;

-- Live price facts of one card (a product, or a merged group with its members).
create or replace function price_v2.card_offer(p_card integer)
returns table (low_cents integer, low_ckey text, pack_qty numeric, pack_unit text)
language sql stable set search_path to '' as $$
  with m as (
    select p_card product_id union all select product_id from price_v2.products where merge_group = p_card
  ), k as (
    select least(x.c, case when l.promo_to is null or l.promo_to > now() then x.pc end) v, x.ckey
    from m join price_v2.live_rows l using (product_id)
    cross join lateral unnest(l.ckeys, l.cents, l.promo_cents) x(ckey, c, pc)
    where x.c > 0
  ), pk as (
    select ci.pack_qty, ci.pack_unit, count(*) n from m join price_v2.chain_items ci using (product_id)
    where ci.pack_qty > 0 and ci.pack_unit in ('kg', 'l') group by 1, 2 order by n desc limit 1
  ), best as (select v, ckey from k order by v, position(':' in ckey) = 0, ckey limit 1)
  select (select v from best), (select ckey from best), (select pk.pack_qty from pk), (select pk.pack_unit from pk)
  where exists (select 1 from k);
$$;

create or replace function public.price_v2_similar(p_product_id integer, p_limit integer default 60)
returns jsonb language sql stable security definer set search_path to '' as $$
with src as (
  select p.product_id, p.sim_core, p.sim_head, coalesce(p.category, 'other') cat
  from price_v2.products p where p.product_id = p_product_id
), cand as materialized (
  select c.product_id, c.name, c.manufacturer, c.scope, c.code,
    case when c.sim_core = s.sim_core then 'same' else 'alt' end kind
  from src s join price_v2.products c
    on c.merge_group is null and c.product_id <> s.product_id
   and (c.sim_core = s.sim_core or (c.sim_head = s.sim_head and coalesce(c.category, 'other') = s.cat))
  where s.sim_head is not null
  limit 600
), priced as materialized (
  select c.*, o.low_cents, o.low_ckey, o.pack_qty, o.pack_unit from cand c cross join lateral price_v2.card_offer(c.product_id) o
), runs as materialized (
  select c.active_run run_id, c.chain_id, c.name chain_name,
    (select count(distinct coalesce(s2.sub_chain_name, s2.sub_chain_id)) from price_v2.stores s2
      where s2.run_id = c.active_run and s2.price_file is not null) > 1 multi
  from price_v2.chains c where c.active_run is not null
), labels as materialized (
  select chain_id ckey, chain_name label from runs
  union all
  select distinct r.chain_id || ':' || coalesce(s.sub_chain_name, s.sub_chain_id), coalesce(s.sub_chain_name, r.chain_name)
  from price_v2.stores s join runs r using (run_id) where r.multi and s.price_file is not null
), rows as (
  select pr.kind, jsonb_build_object(
      'product_id', pr.product_id, 'product_name', pr.name,
      'manufacturer', case when coalesce(pr.manufacturer, '') ~ '^-*$' then null else pr.manufacturer end,
      'barcode', case when pr.scope = '' then pr.code when pr.scope = 'group' then 'g' || pr.code else split_part(pr.code, ':', 2) end,
      'min_price', round(pr.low_cents / 100.0, 2),
      'chain_name', (select min(l.label) from labels l where l.ckey = pr.low_ckey),
      'pack_qty', pr.pack_qty, 'pack_unit', pr.pack_unit,
      'unit_price', case when pr.pack_qty > 0 then round(pr.low_cents / 100.0 / pr.pack_qty, 2) end) item,
    case when pr.pack_qty > 0 then pr.low_cents / pr.pack_qty end sort_unit, pr.low_cents
  from priced pr
), lim as (select greatest(1, least(coalesce(p_limit, 60), 100)) n)
select jsonb_build_object(
  'same', coalesce((select jsonb_agg(item order by sort_unit nulls last, low_cents) from
     (select * from rows where kind = 'same' order by sort_unit nulls last, low_cents limit (select n from lim)) a), '[]'::jsonb),
  'alt', coalesce((select jsonb_agg(item order by sort_unit nulls last, low_cents) from
     (select * from rows where kind = 'alt' order by sort_unit nulls last, low_cents limit (select n from lim)) b), '[]'::jsonb),
  'source', 'supabase-v2');
$$;

-- How many live similar cards each shown card has (for the button label).
create or replace function public.price_v2_similar_counts(p_ids integer[])
returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce(jsonb_object_agg(s.product_id::text, jsonb_build_object('same', s.same, 'alt', s.alt)), '{}'::jsonb)
  from (
    select p.product_id,
      (select count(*) from price_v2.products c where c.merge_group is null and c.sim_core = p.sim_core and c.product_id <> p.product_id
         and (exists (select 1 from price_v2.live_rows l where l.product_id = c.product_id)
              or exists (select 1 from price_v2.products mm join price_v2.live_rows l on l.product_id = mm.product_id where mm.merge_group = c.product_id))) same,
      (select count(*) from price_v2.products c where c.merge_group is null and c.sim_head = p.sim_head and c.sim_core is distinct from p.sim_core
         and coalesce(c.category, 'other') = coalesce(p.category, 'other') and c.product_id <> p.product_id
         and (exists (select 1 from price_v2.live_rows l where l.product_id = c.product_id)
              or exists (select 1 from price_v2.products mm join price_v2.live_rows l on l.product_id = mm.product_id where mm.merge_group = c.product_id))) alt
    from price_v2.products p
    where p.product_id = any(p_ids[1:60]) and p.sim_head is not null
  ) s;
$$;
revoke all on function public.price_v2_similar(integer, integer), public.price_v2_similar_counts(integer[]) from public;
grant execute on function public.price_v2_similar(integer, integer), public.price_v2_similar_counts(integer[]) to anon, authenticated, service_role;
