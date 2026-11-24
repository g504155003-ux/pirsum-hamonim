-- Meat, poultry and fish products named "קפוא" belong in "בשר, עוף ודגים", not in "קפואים".
-- Ice cream, pizza and vegetarian items stay frozen (frozen_keep_words).
create table if not exists price_v2.frozen_keep_words (word text primary key);
create table if not exists price_v2.frozen_keep_pattern (pattern text not null);
grant all on price_v2.frozen_keep_words, price_v2.frozen_keep_pattern to service_role;

insert into price_v2.frozen_keep_words(word)
select unnest(array['גלידה','גלידות','גלידת','ארטיק','קרטיב','שלגון','שלגונים','פיצה','פיצות','טבעול','צמחוני','צמחונית','צמחוניים','טבעוני','טבעונית','טבעוניים','תירס','טופו','סויה','ירקות','תרד','ברוקולי','כרובית','אפונה','עדשים','קינואה','חומוס','פלאפל','גבינה','גבינות','בטטה','דלעת','פטריות','תפוחי אדמה','שעועית','קישוא','קישואים','חציל'])
on conflict do nothing;

create or replace function price_v2.rebuild_frozen_keep_pattern() returns void language sql set search_path to '' as $$
  delete from price_v2.frozen_keep_pattern where true;
  insert into price_v2.frozen_keep_pattern
  select '(^|[^א-תA-Za-z])(' || string_agg(price_v2.word_pattern(word, false), '|' order by length(word) desc) || ')'
  from price_v2.frozen_keep_words having count(*) > 0;
$$;
select price_v2.rebuild_frozen_keep_pattern();

create or replace function price_v2.classify(p_name text) returns text language sql stable set search_path to '' as $$
  with n as (select regexp_replace(p_name, 'ב?טעם\s+\S+(\s+ו\S+)?', ' ', 'g') s),
  b as (select coalesce((select category from price_v2.category_patterns, n where n.s ~ pattern order by priority limit 1), 'other') c)
  select case when b.c = 'frozen'
      and n.s ~ coalesce((select pattern from price_v2.category_patterns where category = 'meat' limit 1), '$^')
      and n.s !~ coalesce((select pattern from price_v2.frozen_keep_pattern limit 1), '$^')
    then 'meat' else b.c end
  from b, n;
$$;

-- One-time reclassification of non-manual products (1,308 moved on 24.11.2026).
update price_v2.product_category pc set category = 'meat', sub = price_v2.classify_sub(p.name, 'meat'), updated_at = now()
from price_v2.products p
where p.scope = pc.scope and p.code = pc.code and pc.category = 'frozen' and not pc.manual
  and price_v2.classify(p.name) = 'meat';
select price_v2.sync_product_category();
select price_v2.refresh_merges();

-- The frozen meat/fish sub-categories are now empty.
delete from price_v2.subcategory_rules where category = 'frozen' and sub in ('meat','fish');
delete from price_v2.subcategories where category = 'frozen' and sub in ('meat','fish');
select price_v2.rebuild_subcategory_patterns();
