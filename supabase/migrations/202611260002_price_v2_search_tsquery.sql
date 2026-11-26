-- Product search words: pack words (שישייה/רביעייה/שלישייה/זוג) also match counts written as numbers (6*1.5, 330*6,
-- X6) and "מארז"; a four-letter word must match whole ("קולה" is not "קולגייט", "במבה" is not "במבוק"), longer words
-- keep the old tolerance for cut names and construct forms; ה/ו prefixes and plural/singular endings also match.
create or replace function price_v2.search_tsquery(p_q text) returns tsquery
language plpgsql immutable parallel safe set search_path to '' as $$
declare
  w text; parts text[] := '{}'; alts text[]; stem text; n text;
  fin constant text := 'כמנפצ'; finals constant text := 'ךםןףץ';
begin
  foreach w in array regexp_split_to_array(btrim(regexp_replace(lower(left(coalesce(p_q, ''), 100)), '[^0-9a-zא-ת]+', ' ', 'g')), ' ') loop
    continue when w = '';
    alts := array[w || ':*'];
    n := case when w in ('שישייה','שישיית','שישיה','שישית','שישיות','שישייות') then '6'
              when w in ('רביעייה','רביעיית','רביעיה','רביעית','רביעיות','רביעייות') then '4'
              when w in ('שלישייה','שלישיית','שלישיה','שלישית','שלישיות','שלישייות') then '3'
              when w in ('זוג','זוגות','זוגי') then '2' end;
    if n is not null then
      -- a pack word also matches the count written as a number (6*1.5, 330*6, X6, 6X330) and "מארז"
      alts := alts || array[n, 'x' || n, n || 'x:*', 'מארז:*']
        || (select array_agg(f || ':*') from unnest(case n
              when '6' then array['שישייה','שישיית','שישיה','שישית']
              when '4' then array['רביעייה','רביעיית','רביעיה','רביעית']
              when '3' then array['שלישייה','שלישיית','שלישיה','שלישית']
              else array['זוג'] end) f where f <> w);
    elsif w ~ '^[א-ת]{3,}$' then
      alts := alts || array['ה' || w || ':*', 'ו' || w || ':*'];          -- "הקולה", "וקולה"
      -- chains cut long names short ("שוקול", "גבינ") and use construct forms ("ביצי", "חטיפי"): from five letters
      -- on, the word without its last letter is enough; a four-letter word must match whole, so "קולה" is not "קולגייט"
      if length(w) >= 5 then alts := alts || array[left(w, -1) || ':*']; end if;
      if length(w) >= 5 and right(w, 2) in ('ות', 'ים') then             -- plural -> singular
        stem := left(w, -2);
        alts := alts || array[stem || 'ה:*', stem || 'ת:*'];
        if strpos(fin, right(stem, 1)) > 0 then
          alts := alts || array[left(stem, -1) || substr(finals, strpos(fin, right(stem, 1)), 1)];
        elsif right(w, 2) = 'ים' then
          alts := alts || array[stem];
        end if;
      elsif length(w) >= 4 and right(w, 1) in ('ה', 'ת') then           -- singular -> plural and the other ending
        stem := left(w, -1);
        alts := alts || array[stem || 'ות:*', stem || (case when right(w, 1) = 'ה' then 'ת' else 'ה' end) || ':*'];
      elsif strpos(finals, right(w, 1)) > 0 then                           -- חטיף -> חטיפים
        stem := left(w, -1) || substr(fin, strpos(finals, right(w, 1)), 1);
        alts := alts || array[stem || 'ים:*', stem || 'ות:*'];
      end if;
    end if;
    parts := parts || ('(' || array_to_string(alts, ' | ') || ')');
  end loop;
  if cardinality(parts) = 0 then return null; end if;
  return to_tsquery('simple', array_to_string(parts, ' & '));
end $$;

do $do$
declare d text; n text;
  old_expr constant text := $a$to_tsquery('simple', string_agg(case when w ~ '^[א-ת]{4,}$' then left(w, length(w) - 1) else w end || ':*', ' & ')) query$a$;
begin
  d := pg_get_functiondef('public.price_v2_catalog(text,text,text,text,text,text,integer,integer,text,text)'::regprocedure);
  execute replace(d, old_expr, $a$price_v2.search_tsquery(min(a.q)) query$a$);
  d := pg_get_functiondef('public.price_v2_suggest(text,integer)'::regprocedure);
  execute replace(d, old_expr, $a$price_v2.search_tsquery(min(a.q)) query$a$);
end $do$;
