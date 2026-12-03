-- Similar products, second version: ignore Latin brand words (when the name has Hebrew words), pack words
-- ("זוג", "שלישיית"...), digits inside words and the maker's name; both tabs keep to the product's category.
set lock_timeout = '20s';
alter table price_v2.products drop column if exists sim_core, drop column if exists sim_head;
drop function if exists price_v2.sim_core(text);
drop function if exists price_v2.sim_words(text);

create or replace function price_v2.sim_words(p_name text, p_maker text) returns text[] language sql immutable parallel safe set search_path to '' as $$
  with t as (
    select w, o from regexp_split_to_table(regexp_replace(lower(coalesce(p_name, '')), '[^a-zא-ת]+', ' ', 'g'), ' ') with ordinality t(w, o)
    where length(w) >= 2
      and w not in ('ליטר','ליט','מל','גרם','גר','קג','יח','יחידות','יחידה','מארז','חבילה','בקבוק','פחית','של','עם','ללא','בטעם','טעם','חדש','מבצע','גדול','קטן','ארוז','אריזה','אריזת','משפחתי','פרימיום',
                    'זוג','שלישיית','שלישית','רביעיית','רביעית','שישיית','שישית','מאגדת','קרטון','מגש','שקית','שקיות')
      and w not in (select m from regexp_split_to_table(regexp_replace(lower(coalesce(p_maker, '')), '[^a-zא-ת]+', ' ', 'g'), ' ') m where length(m) >= 2)
  ), h as (select exists (select 1 from t where w ~ '[א-ת]') heb)
  select coalesce((array_agg(w order by o))[1:2], '{}') from t, h where not h.heb or w ~ '[א-ת]'
$$;
create or replace function price_v2.sim_core(p_name text, p_maker text) returns text language sql immutable parallel safe set search_path to '' as $$
  select w[1] || coalesce(' ' || w[2], '') from (select price_v2.sim_words(p_name, p_maker) w) x
$$;

alter table price_v2.products
  add column sim_core text generated always as (price_v2.sim_core(name, manufacturer)) stored,
  add column sim_head text generated always as ((price_v2.sim_words(name, manufacturer))[1]) stored;
create index products_sim_core on price_v2.products (sim_core) where merge_group is null and sim_core is not null;
create index products_sim_head on price_v2.products (sim_head) where merge_group is null and sim_head is not null;

-- Both tabs keep to the product's category.
do $do$
declare d text; n text;
begin
  d := pg_get_functiondef('public.price_v2_similar(integer,integer)'::regprocedure);
  n := replace(d, $a$and (c.sim_core = s.sim_core or (c.sim_head = s.sim_head and coalesce(c.category, 'other') = s.cat))$a$,
                  $a$and coalesce(c.category, 'other') = s.cat and (c.sim_core = s.sim_core or c.sim_head = s.sim_head)$a$);
  execute n;
  d := pg_get_functiondef('public.price_v2_similar_counts(integer[])'::regprocedure);
  n := replace(d, $a$c.merge_group is null and c.sim_core = p.sim_core and c.product_id <> p.product_id$a$,
                  $a$c.merge_group is null and c.sim_core = p.sim_core and coalesce(c.category, 'other') = coalesce(p.category, 'other') and c.product_id <> p.product_id$a$);
  execute n;
end $do$;
