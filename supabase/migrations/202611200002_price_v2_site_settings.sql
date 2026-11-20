-- 2026-11-20, applied live: a site switch for product photos from Rami Levy's image server.
insert into price_v2.settings (key, value) values ('rami_levy_images', 'on') on conflict (key) do nothing;

create or replace function public.price_v2_site_settings()
returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('rami_levy_images', coalesce((select value from price_v2.settings where key = 'rami_levy_images'), 'on') <> 'off');
$$;
grant execute on function public.price_v2_site_settings() to anon, authenticated;

create or replace function public.price_v2_admin_set_setting(p_secret text, p_key text, p_on boolean)
returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not price_v2.admin_ok(p_secret) then raise exception 'forbidden'; end if;
  if p_key not in ('rami_levy_images') then raise exception 'unknown setting'; end if;
  insert into price_v2.settings (key, value) values (p_key, case when p_on then 'on' else 'off' end)
  on conflict (key) do update set value = excluded.value;
  return public.price_v2_site_settings();
end $$;
revoke all on function public.price_v2_admin_set_setting(text,text,boolean) from public;
grant execute on function public.price_v2_admin_set_setting(text,text,boolean) to anon, authenticated;
