-- The import (service role) needs the category tables; classifying moved out of price_v2_finish into one call
-- after all chains (gateway action refresh_categories), because inside finish parallel imports locked each other.
grant select on price_v2.categories, price_v2.category_rules, price_v2.category_patterns to service_role;
grant select, insert, update on price_v2.product_category to service_role;

do $do$
declare def text := pg_get_functiondef('public.price_v2_finish(integer,jsonb,jsonb)'::regprocedure);
begin
  def := replace(def, E'\n perform price_v2.refresh_categories(p_run);', '');
  execute def;
end $do$;

create or replace function public.price_v2_refresh_categories() returns jsonb
language plpgsql security definer set search_path to '' set statement_timeout to '300s' as $$
declare n integer;
begin
  insert into price_v2.product_category (scope, code, category)
  select p.scope, p.code, price_v2.classify(p.name) from price_v2.products p
  where not exists (select 1 from price_v2.product_category pc where pc.scope = p.scope and pc.code = p.code)
  on conflict (scope, code) do nothing;
  get diagnostics n = row_count;
  perform price_v2.sync_product_category();
  return jsonb_build_object('classified', n);
end $$;
revoke all on function public.price_v2_refresh_categories() from public, anon, authenticated;
grant execute on function public.price_v2_refresh_categories() to service_role;
