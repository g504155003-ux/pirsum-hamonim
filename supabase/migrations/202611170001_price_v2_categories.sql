-- Product categories (תחומים). The price files carry none: a product gets one from word rules on its name,
-- once per barcode for all chains; an administrator's choice (manual) always wins and is never overwritten.
create table price_v2.categories (category text primary key, label text not null, sort integer not null);
insert into price_v2.categories values ('dairy','חלב וגבינות',1), ('eggs','ביצים',2), ('bakery','לחמים ומאפים',3), ('produce','ירקות ופירות',4), ('meat','בשר, עוף ודגים',5), ('frozen','קפואים',6), ('pantry','יבשים ושימורים',7), ('drinks','משקאות',8), ('snacks','חטיפים ומתוקים',9), ('cleaning','ניקיון ובית',10), ('care','טיפוח',11), ('baby','תינוקות',12), ('disposable','חד־פעמי',13), ('other','שונות',14);

create table price_v2.category_rules (
  priority integer not null, category text not null references price_v2.categories, word text not null, exact boolean not null default false,
  primary key (priority, word));

create table price_v2.category_patterns (priority integer primary key, category text not null, pattern text not null);

insert into price_v2.category_rules (priority, category, word, exact)
select 10, 'baby', w, w = any(string_to_array('', '|')) from unnest(string_to_array('חיתול|טיטולים|האגיס|פמפרס|מטרנה|סימילאק|נוטרילון|תמ"ל|מוצץ|מוצצים|בקבוק תינוק|מגבונים לתינוק|מגבוני תינוק|בייבי|תינוק|תינוקות|דייסת|מחית|פורמולה', '|')) w
union all select 20, 'disposable', w, w = any(string_to_array('', '|')) from unnest(string_to_array('חד פעמי|חד"פ|חד-פעמי|צלחות|צלחת קרטון|צלחות פלסטיק|כוסות חד|כוסות קרטון|כוסות פלסטיק|כוס קרטון|מזלגות|כפיות|סכינים חד|מפיות|מפית|נייר אפיה|נייר כסף|רדיד|תבנית אלומיניום|תבניות אלו|מגשי|קשיות|קשית|ניילון נצמד|שקיות סנדוויץ|שקיות הקפאה|שקיות אוכל|קיסמים|מגבות לח', '|')) w
union all select 30, 'cleaning', w, w = any(string_to_array('מגב|דלי', '|')) from unnest(string_to_array('אקונומיקה|נוזל כלים|סבון כלים|ג''ל כלים|כביסה|מרכך כביסה|מטלית|מטליות|ספוג|ספוגים|נייר טואלט|מגבות נייר|מגבת נייר|ממחטות|טישו|שקיות אשפה|שקית אשפה|שקיות זבל|מנקה|מסיר שומנים|מסיר אבנית|ניקוי|סנו|פיירי|מדיח|טבליות למדיח|מטהר|מבשם אוויר|מבשם אויר|מרסס|רצפה|רצפות|פרסיל|אריאל|בדין|לנור|כלור|מגב|מטאטא|דלי|כפפות ניקוי|כפפות גומי|אסטוניש ניקוי|נוזל רצפות|קוטל חרקים|קוטל|רעל לחרקים', '|')) w
union all select 40, 'care', w, w = any(string_to_array('לק|דאו', '|')) from unnest(string_to_array('שמפו|מרכך שיער|סבון|משחת שיניים|מברשת שיניים|מברשות שיניים|דאודורנט|דאורדורנט|דיאודורנט|רול-און|תחבושות|תחבושת|טמפון|טמפונים|פדים|תרחיץ|ג''ל רחצה|תער|סכין גילוח|סכיני גילוח|קצף גילוח|מי פה|לק|שפתון|שפתונים|מסקרה|איפור|קונסילר|בושם|אדפ|א.ד.פ|אדט|סרום|מייק|פודרה|סומק|צבע לשיער|קולגייט|ניוואה|דאב|ספריי לשיער|ג''ל לשיער|מסיר איפור|צמר גפן|מקלוני אוזניים|פלסטר|פלסטרים|ויטמין|תוסף תזונה|קרם ידיים|קרם גוף|קרם פנים|קרם הגנה|קרם לחות|קרם לילה|קרם יום|תחליב|טיפוח|הלבנה|מסכה לשיער|מסכת|אוראלי|סנסודיין|אורביט לשיניים|חוט דנטלי|קרם גילוח|שעווה|מרכך|דאו|עדשות מגע|עדשות|מגבונים|מגבוני|עפרון שפתיים|עפרון עיניים|עיפרון שפתיים|עיפרון עיניים|גלוס|ליפגלוס|ליפסטיק|תוחם|אייליינר|צללית|טיינט|באלם|פריימר|ברונזר|היילייטר|מסיכת|מסכה|מסכת פנים|רקסונה|פנטן|פלמוליב|אולוויז|ליידי ספיד|משחת|לייף|פינצטה|שפתיים', '|')) w
union all select 50, 'cleaning', w, w = any(string_to_array('סיר|כוס|מאג|מגש|נר|כף|פח|כלי', '|')) from unnest(string_to_array('צלחת|קערה|קערת|קערית|סיר|סירים|מחבת|תבנית|תבניות|כוס|כוסות|ספל|מאג|קומקום|מסננת|קרש|מגש|מכסה|מיכל|צנצנת|קופסה|קופסא|קופסאות|נר|נרות|פתיל|פתילים|מצית|גפרורים|סוללות|סוללה|נורה|נורת|מטריה|שטיח|כרית|כריות|סדין|מצעים|מגבת|מגבות|סכין|סכינים|מזלג|כף|כפות|כפית|מצקת|מספריים|קולפן|פומפיה|מלקחיים|שואב|מאוורר|תנור|מיקרוגל|מיקסר|בלנדר|מגהץ|מייבש|מכונת|טוסטר|קוצץ|כבל|מטען|אוזניות|מנגל|פחם|שיפודי|שיפודים|מפה|מפת|מפות|מיחם|פח|אשפתון|מתלה|סלסלה|כלי|דבק|מברשת|מגרדת|קסרול|סכו"ם|סכום|חנוכיה|חנוכייה|פמוט|פמוטים|קנקן|מדבקות', '|')) w
union all select 60, 'frozen', w, w = any(string_to_array('', '|')) from unnest(string_to_array('קפוא|קפואה|קפואים|קפואות|גלידה|גלידת|גלידות|ארטיק|שלגון|שלגונים|קרטיב|מוצרי קפואים|פיצה|פיצות', '|')) w
union all select 70, 'eggs', w, w = any(string_to_array('', '|')) from unnest(string_to_array('ביצים|ביצה', '|')) w
union all select 80, 'snacks', w, w = any(string_to_array('ופל', '|')) from unnest(string_to_array('שוקולד|חטיף|חטיפי|חטיפים|במבה|ביסלי|צ''יפס|ציפס|צ''יטוס|דוריטוס|סוכריות|סוכריה|ממתק|ממתקים|וופל|ופלים|ופל|מסטיק|פופקורן|אפרופו|תפוצ''יפס|תפוציפס|קליק|פסק זמן|כיף כף|מרשמלו|גומי|עוגיות|עוגייה|עוגיה|פיצוחים|גרעינים|בייגלה|בייגלך|קרקר|קרקרים|פרינגלס|אוראו|טוויקס|קיטקט|קינדר|מקופלת|עדשים שוקולד|פררו|נוטלה ביסקוויט|ביסקוויט|ביסקויט|קורני|חטיף אנרגיה|לוקום|חלבה|סוכריית|בוטנים|בוטן|קשיו|פיסטוק|פקאן|גרעיני|לקקן|בונבוניירה|טופי|מרציפן', '|')) w
union all select 90, 'drinks', w, w = any(string_to_array('מים|יין|רום|תה|בלו|XL|מי', '|')) from unnest(string_to_array('מים|משקה|משקאות|מיץ|קולה|קוקה|ספרייט|פאנטה|סודה|בירה|יין|יינות|וודקה|ויסקי|ערק|ליקר|קוניאק|רום|ג''ין|טקילה|נקטר|תפוזינה|פריגת|שוופס|סיידר|תה|קפה|נס קפה|נסקפה|נספרסו|קפסולות|טרופית|פיוז|רד בול|אייס תה|לימונדה|סירופ|פטל|ספרינג|בלו|XL|שוויפס|מלטי|וויסקי|קברנה|מרלו|שרדונה|מי|שמפניה', '|')) w
union all select 100, 'pantry', w, w = any(string_to_array('', '|')) from unnest(string_to_array('תבלין|תבלינים|פלפל שחור|פלפל לבן|פפריקה|כמון|כורכום|ראס אל|קינמון|אורגנו|בזיליקום יבש|עלי דפנה|ציפורן|אגוז מוסקט|מלח|רסק|שימורי|שימור|קופסת|רוטב|רטבים|ממרח', '|')) w
union all select 110, 'dairy', w, w = any(string_to_array('פטה|ברי|אשל|גיל|דני', '|')) from unnest(string_to_array('חלב|גבינה|גבינת|גבינות|גבנ|קוטג''|קוטג|יוגורט|לבנה|לאבנה|שמנת|חמאה|מעדן|מעדני|מילקי|דנונה|בולגרית|צפתית|פרמזן|מוצרלה|ריקוטה|מסקרפונה|קפיר|שוקו|פודינג|יופלה|אקטיביה|גמדים|גאודה|אמנטל|צ''דר|פטה|ברי|קממבר|טל העמק|פרוביוטי|אשל|גיל|דני|יולו', '|')) w
union all select 120, 'bakery', w, w = any(string_to_array('חלה|טוסט', '|')) from unnest(string_to_array('לחם|לחמני|לחמניה|לחמניות|פיתה|פיתות|חלה|חלות|בגט|באגט|טורטיה|טורטייה|לאפה|מאפה|מאפים|עוגה|עוגת|עוגות|קרואסון|בורקס|רוגלך|מצה|מצות|פריכיות|פריכית|לחמית|בייגל|ג''בטה|פוקצ''ה|קראנץ''|רולדה|מאפינס|מאפין|דונאט|סופגני|סופגניה|שטרודל|פרוסות לחם|טוסט|קרוטונים|פירורי לחם|בצק|עלים בצק|פתי בר', '|')) w
union all select 130, 'meat', w, w = any(string_to_array('דג|כבד|כתף|בורי|צלי', '|')) from unnest(string_to_array('עוף|עופות|חזה|כרעיים|כרעי|שוקיים|שוקי עוף|שניצל|שניצלים|בשר|בקר|נקניק|נקניקיות|נקניקייה|קבב|המבורגר|כנפיים|כנפי|הודו|סלמון|טונה|דג|דגים|פילה|אמנון|לברק|דניס|סרדינים|סרדין|פרגית|כבד|כבדי|קציצות|קציצה|פסטרמה|סלמי|אנטריקוט|צלעות|אסאדו|כתף|פולקע|שווארמה|שניצלונים|קורנדביף|מוסר|הרינג|מטיאס|לקרדה|שרימפס|בורי|מקרל|בקלה|נסיכת הנילוס|פילה מושט|קבנוס|קבנוסים|צלי|פרוסות הודו|פרוסות עוף|פטה כבד|חזה עוף|סטייק|שריר|סינטה|פיקניה|אוסובוקו|נתח|עצמות|צוואר|קובה|קבוקים|שייטל|קישקע|גולש|פרגיות|כרעיים עוף', '|')) w
union all select 140, 'produce', w, w = any(string_to_array('ענב|שום|תמר|סלק|ליים|פרי', '|')) from unnest(string_to_array('עגבני|עגבניות|עגבניה|מלפפון|מלפפונים|גזר|בצל|בצלים|תפוח|תפוחים|תפו"א|תפוא|תפוחי אדמה|בננה|בננות|תפוז|תפוזים|קלמנטינה|קלמנטינות|לימון|לימונים|אבוקדו|חסה|כרוב|פלפל|פלפלים|חציל|חצילים|קישוא|קישואים|דלעת|ענב|ענבים|אגס|אגסים|אפרסק|אפרסקים|נקטרינה|שזיף|שזיפים|תות|תותים|מלון|אבטיח|פטרוזיליה|כוסברה|שמיר|נענע|שום|סלרי|ברוקולי|כרובית|בטטה|תמר|תמרים|רימון|רימונים|קיווי|מנגו|אננס|פטריות|פטריה|תירס|צנונית|סלק|קולורבי|לוביה|אפונה ירוקה|שעועית ירוקה|פומלה|אשכולית|ליים|פסיפלורה|תאנה|תאנים|אפרסמון|דובדבנים|פירות|ירקות|ירק|נבטים|כרישה|בצל ירוק|עלי בייבי|ארוגולה|רוקט|תרד|במיה|אוכמניות|דובדבן|משמש|פרי', '|')) w
union all select 150, 'pantry', w, w = any(string_to_array('פנה|זית|פול', '|')) from unnest(string_to_array('אורז|פסטה|ספגטי|פתיתים|קמח|סוכר|שמן|עדשים|שעועית|חומוס|גרגרי|קוסקוס|בורגול|קורנפלקס|דגני|דגנים|שיבולת|קוואקר|גרנולה|טחינה|קטשופ|מיונז|חרדל|זיתים|חמוצים|כבושים|ריבה|דבש|נוטלה|אבקת|תרכיז|מרק|אטריות|נודלס|שמרים|אבקת אפיה|וניל|קקאו|קינואה|אפונה|אגוזים|אגוזי|שקדים|צימוקים|פירות יבשים|חומץ|סילאן|מרגרינה|ג''לי|ג''לטין|מקרוני|לזניה|ניוקי|פנה|פוזילי|כוסמת|גריסים|פשתן|צ''יה|שומשום|סויה|רוטב סויה|ממרחים|חלבה|טונה בשמן|קמח מצה|פירורי|פודינג אינסטנט|פתי בר|תירס שימורים|שמן זית|שמן קנולה|זית|חמאת בוטנים|חמוציות|צימוק|קוקוס|זעתר|סחוג|אריסה|חזרת|תבליני|תיבול|קורנפלור|חיטה|גריסי|זרעי|צנובר|ערמונים|לפתניה|לפתניות|פול|רוזמרין|בזיליקום|טימין|טופו|ממתיק|סוכרזית', '|')) w;

-- a word may carry one Hebrew prefix letter (ו ה ל ב ש כ) unless it is an exact short word;
-- "בטעם X" describes a flavour, not what the product is, so it is left out of the match
create or replace function price_v2.rebuild_category_patterns() returns void language sql set search_path to '' as $$
  delete from price_v2.category_patterns where true;
  insert into price_v2.category_patterns
  select priority, min(category), '(^|[^א-תA-Za-z])(' || string_agg(
      case when exact then '' else '[והלבשכ]?' end ||
      regexp_replace(word, '([.*+?^${}()|\[\]\\])', '\\\1', 'g') || case when exact then '($|[^א-תA-Za-z])' else '' end,
      '|' order by length(word) desc) || ')'
  from price_v2.category_rules group by priority;
$$;
select price_v2.rebuild_category_patterns();

create or replace function price_v2.classify(p_name text) returns text language sql stable set search_path to '' as $$
  select coalesce((select category from price_v2.category_patterns
                   where regexp_replace(p_name, 'ב?טעם\s+\S+(\s+ו\S+)?', ' ', 'g') ~ pattern order by priority limit 1), 'other');
$$;


delete from price_v2.category_rules where word in ('בייבי', 'XL') or (word = 'פתי בר' and priority <> 80);
update price_v2.category_rules set exact = true where word = 'ליקר';
insert into price_v2.category_rules (priority, category, word, exact) values (80, 'snacks', 'פתי בר', false), (80, 'snacks', 'ליקריץ', false)
on conflict do nothing;
select price_v2.rebuild_category_patterns();

create table price_v2.product_category (
  scope text not null, code text not null, category text not null references price_v2.categories,
  manual boolean not null default false, updated_at timestamptz not null default now(), primary key (scope, code));

alter table price_v2.categories enable row level security;
alter table price_v2.category_rules enable row level security;
alter table price_v2.category_patterns enable row level security;
alter table price_v2.product_category enable row level security;
revoke all on price_v2.categories, price_v2.category_rules, price_v2.category_patterns, price_v2.product_category from public, anon, authenticated;


-- the category also sits on the product row, so the catalog filters it while scanning
alter table price_v2.products add column if not exists category text;
create index if not exists products_category_name on price_v2.products ((coalesce(category,'other')), name, product_id);
create index if not exists product_category_category on price_v2.product_category (category);
create index if not exists chain_items_product on price_v2.chain_items (product_id);

create or replace function price_v2.sync_product_category(p_run integer default null) returns void language sql set search_path to '' as $$
  update price_v2.products p set category = pc.category
  from price_v2.product_category pc
  where pc.scope = p.scope and pc.code = p.code and p.category is distinct from pc.category
    and (p_run is null or exists (select 1 from price_v2.chain_items ci where ci.run_id = p_run and ci.product_id = p.product_id));
$$;

create or replace function price_v2.refresh_categories(p_run integer default null) returns integer
language plpgsql set search_path to '' set statement_timeout to '300s' as $$
declare n integer;
begin
  insert into price_v2.product_category (scope, code, category)
  select p.scope, p.code, price_v2.classify(p.name) from price_v2.products p
  where (p_run is null or exists (select 1 from price_v2.chain_items ci where ci.run_id = p_run and ci.product_id = p.product_id))
  on conflict (scope, code) do update set category = excluded.category, updated_at = now()
  where not price_v2.product_category.manual and price_v2.product_category.category <> excluded.category;
  get diagnostics n = row_count;
  perform price_v2.sync_product_category(p_run);
  return n;
end $$;
select price_v2.refresh_categories();

-- every finished import classifies its products
do $do$
declare def text := pg_get_functiondef('public.price_v2_finish(integer,jsonb,jsonb)'::regprocedure);
begin
  def := replace(def, 'update price_v2.chains set active_run = p_run, updated_at = now() where chain_id = c;',
    'update price_v2.chains set active_run = p_run, updated_at = now() where chain_id = c;
 perform price_v2.refresh_categories(p_run);');
  execute def;
end $do$;

-- catalog and total: optional category filter (p_category); each catalog product says its category
do $do$
declare def text := pg_get_functiondef('public.price_v2_catalog(text,text,text,text,text,text,integer,integer)'::regprocedure);
begin
  def := replace(def, $q$p_offset integer DEFAULT 0)$q$, $q$p_offset integer DEFAULT 0, p_category text DEFAULT ''::text)$q$);
  def := replace(def, $q$coalesce(p_city,'') city,$q$, $q$coalesce(p_city,'') city, coalesce(p_category,'') cat,$q$);
  def := replace(def, $q$   and (a.mode <> 'promotions' or p.product_id in (select product_id from promo_products))$q$,
     $q$   and (a.mode <> 'promotions' or p.product_id in (select product_id from promo_products))
   and (a.cat = '' or coalesce(p.category, 'other') = a.cat)$q$);
  def := replace(def, $q$'shared_barcode', p.scope = '',$q$, $q$'shared_barcode', p.scope = '', 'category', coalesce(p.category, 'other'),$q$);
  drop function public.price_v2_catalog(text,text,text,text,text,text,integer,integer);
  execute def;
  def := pg_get_functiondef('public.price_v2_total(text,text,text,text,text,text)'::regprocedure);
  def := replace(def, $q$p_city text DEFAULT ''::text)$q$, $q$p_city text DEFAULT ''::text, p_category text DEFAULT ''::text)$q$);
  def := replace(def, $q$coalesce(p_store,'') store, coalesce(p_city,'') city,$q$, $q$coalesce(p_store,'') store, coalesce(p_city,'') city, coalesce(p_category,'') cat,$q$);
  def := replace(def, $q$and (a.mode <> 'promotions' or p.product_id in (select product_id from promo_products));$q$,
                      $q$and (a.mode <> 'promotions' or p.product_id in (select product_id from promo_products))
and (a.cat = '' or coalesce(p.category, 'other') = a.cat);$q$);
  drop function public.price_v2_total(text,text,text,text,text,text);
  execute def;
end $do$;
grant execute on function public.price_v2_catalog(text,text,text,text,text,text,integer,integer,text) to anon, authenticated, service_role;
grant execute on function public.price_v2_total(text,text,text,text,text,text,text) to anon, authenticated, service_role;

create or replace function public.price_v2_categories() returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('category', category, 'label', label) order by sort), '[]'::jsonb) from price_v2.categories;
$$;
grant execute on function public.price_v2_categories() to anon, authenticated, service_role;

-- administration (Base44 function adminProductCategories). The secret is set separately in
-- price_v2.settings (key admin_secret) and in the Base44 secret PRICE_ADMIN_SECRET; it is not kept in the repository.
create or replace function price_v2.admin_ok(p_secret text) returns boolean language sql stable set search_path to '' as $$
  select coalesce(length(p_secret) >= 32 and p_secret = (select value from price_v2.settings where key = 'admin_secret'), false);
$$;

create or replace function public.price_v2_admin_products(p_secret text, p_query text default '', p_category text default '',
  p_manual text default '', p_offset integer default 0, p_limit integer default 50)
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare q text := btrim(coalesce(p_query, '')); lim integer := least(greatest(coalesce(p_limit, 50), 1), 200);
  off integer := greatest(coalesce(p_offset, 0), 0); result jsonb;
begin
  if not price_v2.admin_ok(p_secret) then raise exception 'forbidden'; end if;
  with live as (
    select distinct ci.product_id from price_v2.chain_items ci join price_v2.chains c on c.active_run = ci.run_id
  ), rows as (
    select p.product_id, p.scope, p.code, p.name, p.manufacturer,
      coalesce(pc.category, 'other') category, coalesce(pc.manual, false) manual
    from price_v2.products p join live using (product_id)
    left join price_v2.product_category pc on pc.scope = p.scope and pc.code = p.code
    where (q = '' or p.name ilike '%' || q || '%' or (p.scope = '' and p.code = ltrim(q, '0')))
      and (coalesce(p_category, '') = '' or coalesce(pc.category, 'other') = p_category)
      and (coalesce(p_manual, '') = '' or coalesce(pc.manual, false) = (p_manual = 'manual'))
  ), page as (
    select * from rows order by name, product_id limit lim offset off
  )
  select jsonb_build_object(
    'total', (select count(*) from rows),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'scope', g.scope, 'code', g.code,
        'barcode', case when g.scope = '' then g.code else split_part(g.code, ':', 2) end,
        'name', g.name, 'manufacturer', g.manufacturer, 'category', g.category, 'manual', g.manual,
        'chains', (select jsonb_agg(distinct c.name) from price_v2.chain_items ci join price_v2.chains c on c.active_run = ci.run_id
                   where ci.product_id = g.product_id)) order by g.name, g.product_id) from page g), '[]'::jsonb))
  into result;
  return result;
end $$;

create or replace function public.price_v2_admin_set_category(p_secret text, p_items jsonb, p_category text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare n integer;
begin
  if not price_v2.admin_ok(p_secret) then raise exception 'forbidden'; end if;
  if not exists (select 1 from price_v2.categories where category = p_category) then raise exception 'unknown category'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 500 then raise exception 'bad items'; end if;
  insert into price_v2.product_category (scope, code, category, manual, updated_at)
  select coalesce(x->>'scope', ''), x->>'code', p_category, true, now()
  from jsonb_array_elements(p_items) x
  where x->>'code' is not null and exists (select 1 from price_v2.products p where p.scope = coalesce(x->>'scope', '') and p.code = x->>'code')
  on conflict (scope, code) do update set category = excluded.category, manual = true, updated_at = now();
  get diagnostics n = row_count;
  perform price_v2.sync_product_category();
  return jsonb_build_object('updated', n);
end $$;

create or replace function public.price_v2_admin_reset_category(p_secret text, p_items jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare n integer;
begin
  if not price_v2.admin_ok(p_secret) then raise exception 'forbidden'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 500 then raise exception 'bad items'; end if;
  update price_v2.product_category pc set category = price_v2.classify(p.name), manual = false, updated_at = now()
  from price_v2.products p, jsonb_array_elements(p_items) x
  where p.scope = pc.scope and p.code = pc.code and pc.scope = coalesce(x->>'scope', '') and pc.code = x->>'code';
  get diagnostics n = row_count;
  perform price_v2.sync_product_category();
  return jsonb_build_object('updated', n);
end $$;

revoke all on function public.price_v2_admin_products(text,text,text,text,integer,integer) from public;
revoke all on function public.price_v2_admin_set_category(text,jsonb,text) from public;
revoke all on function public.price_v2_admin_reset_category(text,jsonb) from public;
grant execute on function public.price_v2_admin_products(text,text,text,text,integer,integer) to anon, service_role;
grant execute on function public.price_v2_admin_set_category(text,jsonb,text) to anon, service_role;
grant execute on function public.price_v2_admin_reset_category(text,jsonb) to anon, service_role;
