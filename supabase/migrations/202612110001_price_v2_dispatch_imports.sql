-- Start the daily price imports from the database, on time. GitHub's own schedule ran up to 17 hours late (Dec 2026).
-- Needs a GitHub fine-grained token (this repository only, Actions: read and write) saved in Supabase Vault
-- under the name github_dispatch_token. Without it the jobs do nothing and GitHub's backup schedule still runs.
create extension if not exists pg_net;

create or replace function price_v2.dispatch_import(p_slot text default '')
returns text language plpgsql security definer set search_path = '' as $$
declare
  tok text;
begin
  select decrypted_secret into tok from vault.decrypted_secrets where name = 'github_dispatch_token' limit 1;
  if tok is null or tok = '' then
    return 'no token';
  end if;
  perform net.http_post(
    url := 'https://api.github.com/repos/g504155003-ux/pirsum-hamonim/actions/workflows/price-sync-v2.yml/dispatches',
    headers := jsonb_build_object('Authorization', 'Bearer ' || tok, 'Accept', 'application/vnd.github+json',
                                  'X-GitHub-Api-Version', '2022-11-28', 'User-Agent', 'pirsum-hamonim-db',
                                  'Content-Type', 'application/json'),
    body := jsonb_build_object('ref', 'main',
                               'inputs', case when p_slot = 'midday' then jsonb_build_object('slot', 'midday') else '{}'::jsonb end));
  return 'sent';
end $$;
revoke all on function price_v2.dispatch_import(text) from public, anon, authenticated;

select cron.schedule('price-v2-dispatch-all', '41 3 * * *', $$select price_v2.dispatch_import('')$$);
select cron.schedule('price-v2-dispatch-midday', '30 9 * * *', $$select price_v2.dispatch_import('midday')$$);
