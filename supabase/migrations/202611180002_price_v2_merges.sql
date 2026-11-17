-- Merges (איחוד מוצרים): products that each chain sells under its own code (fruit, vegetables, bulk goods)
-- are shown as one card. A name sold by weight in some chains and by the unit in others gets two merges,
-- one per kind; each card links to the other. Applied to the live project on 2026-11-18 as migrations
-- price_v2_merge_groups, price_v2_merge_categories_exclude_groups, price_v2_merge_title_prefers_plain_name,
-- price_v2_catalog_merges(_member_name/_fast/_any), price_v2_catalog_sel_members and price_v2_admin_merges.
-- This file records the schema and the merge functions. price_v2_catalog / price_v2_total / price_v2_suggest
-- were patched in place: a card's prices are its own plus those of the products whose merge_group points at it,
-- members are hidden (merge_group is null), price rows carry item_name, weighted, uom, pack and kg_price, and a
-- merged card carries "merge": {kind, chains, other: {product_id, kind, chains, name}}. The live definitions are
-- the reference (select pg_get_functiondef('public.price_v2_catalog'::regproc)).

create table price_v2.merge_groups (
  group_id integer generated always as identity primary key,
  base text not null,
  kind text not null check (kind in ('weight','unit')),
  title text,
  title_manual boolean not null default false,
  member_chains integer not null default 0,
  created_at timestamptz not null default now(),
  unique (base, kind));

create table price_v2.merge_members (
  scope text not null,
  code text not null,
  group_id integer references price_v2.merge_groups on delete set null,
  manual boolean not null default false,   -- set from the admin page; the daily refresh keeps it
  updated_at timestamptz not null default now(),
  primary key (scope, code));

alter table price_v2.products add column if not exists merge_group integer;  -- product_id of the merge's card
create index if not exists products_merge_group on price_v2.products (merge_group) where merge_group is not null;

-- price per kilogram of one price row; null when it cannot be told (a unit without weight, an odd unit of measure)
create or replace function price_v2.kg_price(p_price numeric, p_weighted boolean, p_uom text, p_pack_qty numeric, p_pack_unit text)
returns numeric language sql immutable set search_path to '' as $$
  select case
    when p_weighted then case
      when coalesce(btrim(p_uom), '') ~ '^(1 ?)?(קילוגרם|ק"ג|קג|ק״ג|ק''ג)?$' then p_price
      when btrim(p_uom) ~ '^100 ?(גרם|גר)' then p_price * 10
      else null end
    when p_pack_unit = 'kg' and p_pack_qty > 0 then round(p_price / p_pack_qty, 2)
    else null end;
$$;

-- the name without the words that only say how it is sold
create or replace function price_v2.merge_base(p_name text)
returns text language sql immutable set search_path to '' as $$
  select btrim(regexp_replace(regexp_replace(regexp_replace(regexp_replace(lower(coalesce(p_name, '')),
    '\([^)]*\)', ' ', 'g'),
    '[^א-תa-z0-9%]+', ' ', 'g'),
    '(^| )(ב?תפזורת|ב?משקל|לק ?ג|ק ?ג|קג|טרי|טריה|טריים|ארוז|ארוזה|ארוזים|ל?יחידה|יחידות|יח|בשקית|ברשת)(?= |$)', ' ', 'g'),
    ' +', ' ', 'g'));
$$;

-- price_v2.refresh_merges(), price_v2.sync_group_categories(), price_v2.merge_member_json() and the admin RPCs
-- price_v2_admin_merges / _merge_candidates / _merge_set / _merge_reset / _merge_create / _merge_rename
-- (all checking price_v2.admin_ok(p_secret)) are defined live; refresh_merges() runs after every import
-- from public.price_v2_refresh_categories() and after every change on the admin page (about 3 seconds).
