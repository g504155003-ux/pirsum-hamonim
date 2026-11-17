-- Sub-categories (תתי־תחום): tables, word rules, classification, catalog/total filter p_subcategory, admin API.
-- Sub-categories (תתי־תחום) inside each category. Same word method as the categories; 'other' (אחר) catches the rest.
create table price_v2.subcategories (
  category text not null references price_v2.categories, sub text not null, label text not null, sort integer not null,
  primary key (category, sub));
create table price_v2.subcategory_rules (
  category text not null, sub text not null, priority integer not null, word text not null, exact boolean not null default false,
  primary key (category, priority, word), foreign key (category, sub) references price_v2.subcategories);
create table price_v2.subcategory_patterns (category text not null, priority integer not null, sub text not null, pattern text not null,
  primary key (category, priority));
alter table price_v2.subcategories enable row level security;
alter table price_v2.subcategory_rules enable row level security;
alter table price_v2.subcategory_patterns enable row level security;
revoke all on price_v2.subcategories, price_v2.subcategory_rules, price_v2.subcategory_patterns from public, anon, authenticated;
grant select on price_v2.subcategories, price_v2.subcategory_rules, price_v2.subcategory_patterns to service_role;
insert into price_v2.subcategories (category, sub, label, sort) values
('dairy','cheese','גבינות',1),
('dairy','yogurt','יוגורטים ומעדנים',2),
('dairy','cream','שמנת וחמאה',3),
('dairy','milk','חלב ומשקאות חלב',4),
('bakery','cakes','עוגות',1),
('bakery','pastries','מאפים ובורקס',2),
('bakery','matza','מצות ופריכיות',3),
('bakery','rolls','לחמניות ופיתות',4),
('bakery','bread','לחמים',5),
('produce','herbs','עלים ועשבי תיבול',1),
('produce','veg','ירקות',2),
('produce','fruit','פירות',3),
('meat','deli','נקניקים ופסטרמות',1),
('meat','fish','דגים',2),
('meat','poultry','עוף והודו',3),
('meat','beef','בשר',4),
('frozen','icecream','גלידות וארטיקים',1),
('frozen','pizza','מאפים ופיצות',2),
('frozen','fish','דגים קפואים',3),
('frozen','meat','בשר ועוף קפוא',4),
('frozen','veg','ירקות קפואים',5),
('pantry','breakfast','דגני בוקר',1),
('pantry','spreads','ממרחים ודבש',2),
('pantry','oils','שמנים',3),
('pantry','rice_pasta','אורז ופסטה',4),
('pantry','baking','קמח, סוכר ואפייה',5),
('pantry','spices','תבלינים ורטבים',6),
('pantry','canned','שימורים',7),
('pantry','legumes','קטניות ודגנים',8),
('drinks','coffee_tea','קפה ותה',1),
('drinks','wine','יין',2),
('drinks','alcohol','אלכוהול ובירה',3),
('drinks','water','מים',4),
('drinks','soft','משקאות קלים ומיצים',5),
('snacks','nuts','פיצוחים ואגוזים',1),
('snacks','cookies','עוגיות ובפלים',2),
('snacks','salty','חטיפים מלוחים',3),
('snacks','sweets','שוקולד וממתקים',4),
('cleaning','laundry','כביסה',1),
('cleaning','dishes','כלים ומדיח',2),
('cleaning','paper','נייר ומגבות',3),
('cleaning','electric','חשמל וסוללות',4),
('cleaning','kitchen','כלי בית ומטבח',5),
('cleaning','home','ניקוי הבית',6),
('care','feminine','היגיינה נשית',1),
('care','shaving','גילוח',2),
('care','teeth','שיניים',3),
('care','hair','שיער',4),
('care','makeup','איפור',5),
('care','perfume','בשמים ודאודורנטים',6),
('care','vitamins','ויטמינים ותרופות',7),
('care','bath','רחצה וסבון',8),
('baby','diapers','חיתולים ומגבונים',1),
('baby','food','מזון תינוקות ותמ"ל',2),
('baby','pacifier','מוצצים ובקבוקים',3),
('disposable','cutlery','סכו"ם',1),
('disposable','napkins','מפיות',2),
('disposable','baking_paper','נייר אפייה ואלומיניום',3),
('disposable','bags','שקיות',4),
('disposable','plates','צלחות וכוסות',5),
('baby','other','אחר',99),
('bakery','other','אחר',99),
('care','other','אחר',99),
('cleaning','other','אחר',99),
('dairy','other','אחר',99),
('disposable','other','אחר',99),
('drinks','other','אחר',99),
('frozen','other','אחר',99),
('meat','other','אחר',99),
('pantry','other','אחר',99),
('produce','other','אחר',99),
('snacks','other','אחר',99);

insert into price_v2.subcategory_rules (category, sub, priority, word, exact)
select 'dairy', 'cheese', 1, w, w = any(string_to_array('פטה|ברי', '|')) from unnest(string_to_array('גבינה|גבינת|גבינות|גבנ|קוטג''|קוטג|בולגרית|צפתית|פרמזן|מוצרלה|ריקוטה|מסקרפונה|גאודה|אמנטל|צ''דר|פטה|ברי|קממבר|לבנה|לאבנה|חלומי', '|')) w
union all select 'dairy', 'yogurt', 2, w, w = any(string_to_array('דני', '|')) from unnest(string_to_array('יוגורט|מעדן|מעדני|פודינג|מילקי|דנונה|יופלה|אקטיביה|גמדים|פרוביוטי|יולו|דני|מוס', '|')) w
union all select 'dairy', 'cream', 3, w, w = any(string_to_array('', '|')) from unnest(string_to_array('שמנת|חמאה', '|')) w
union all select 'dairy', 'milk', 4, w, w = any(string_to_array('לבן|אשל|גיל', '|')) from unnest(string_to_array('חלב|שוקו|קפיר|לבן|אשל|גיל|משקה', '|')) w
union all select 'bakery', 'cakes', 1, w, w = any(string_to_array('', '|')) from unnest(string_to_array('עוגה|עוגת|עוגות|רולדה|מאפינס|מאפין|דונאט|סופגני|סופגניה|שטרודל', '|')) w
union all select 'bakery', 'pastries', 2, w, w = any(string_to_array('', '|')) from unnest(string_to_array('מאפה|מאפים|בורקס|רוגלך|קרואסון|בצק', '|')) w
union all select 'bakery', 'matza', 3, w, w = any(string_to_array('', '|')) from unnest(string_to_array('מצה|מצות|פריכיות|פריכית', '|')) w
union all select 'bakery', 'rolls', 4, w, w = any(string_to_array('', '|')) from unnest(string_to_array('לחמני|לחמניה|לחמניות|פיתה|פיתות|טורטיה|טורטייה|לאפה|בגט|באגט|בייגל', '|')) w
union all select 'bakery', 'bread', 5, w, w = any(string_to_array('חלה|טוסט', '|')) from unnest(string_to_array('לחם|חלה|חלות|טוסט|ג''בטה|פוקצ''ה|פרוסות', '|')) w
union all select 'produce', 'herbs', 1, w, w = any(string_to_array('', '|')) from unnest(string_to_array('פטרוזיליה|פטרוזליה|כוסברה|שמיר|נענע|בזיליקום|רוזמרין|טימין|מרווה|עלי בייבי|ארוגולה|רוקט|חסה|תרד|נבטים', '|')) w
union all select 'produce', 'veg', 2, w, w = any(string_to_array('סלק|שום', '|')) from unnest(string_to_array('תפוחי אדמה|תפוח אדמה|תפו"א|תפוא|עגבני|מלפפון|מלפפונים|גזר|בצל|בצלים|כרוב|פלפל|פלפלים|חציל|קישוא|דלעת|סלרי|ברוקולי|כרובית|בטטה|פטריות|פטריה|תירס|צנונית|סלק|קולורבי|לוביה|אפונה|שעועית ירוקה|כרישה|ירקות|ירק|במיה|שום|ארטישוק|אנדיב', '|')) w
union all select 'produce', 'fruit', 3, w, w = any(string_to_array('ענב|תמר|ליים|פרי', '|')) from unnest(string_to_array('תפוח|תפוחים|בננה|בננות|תפוז|תפוזים|קלמנטינ|לימון|לימונים|אבוקדו|ענב|ענבים|אגס|אפרסק|נקטרינה|שזיף|תות|מלון|אבטיח|תמר|תמרים|רימון|קיווי|מנגו|אננס|פומלה|אשכולית|ליים|פסיפלורה|תאנה|תאנים|אפרסמון|דובדבן|אוכמניות|משמש|פירות|פרי', '|')) w
union all select 'meat', 'deli', 1, w, w = any(string_to_array('', '|')) from unnest(string_to_array('נקניק|נקניקיות|נקניקייה|פסטרמה|סלמי|קבנוס|קבנוסים|פרוסות הודו|קורנדביף', '|')) w
union all select 'meat', 'fish', 2, w, w = any(string_to_array('דג|בורי', '|')) from unnest(string_to_array('דג|דגים|סלמון|טונה|אמנון|לברק|דניס|סרדין|מושט|הרינג|מטיאס|לקרדה|שרימפס|בורי|מקרל|בקלה|נסיכת|קרפיון', '|')) w
union all select 'meat', 'poultry', 3, w, w = any(string_to_array('כבד', '|')) from unnest(string_to_array('עוף|עופות|הודו|חזה|כרעיים|כרעי|שוקיים|פרגית|פרגיות|כנפיים|כנפי|שניצל|כבד|קורקבן', '|')) w
union all select 'meat', 'beef', 4, w, w = any(string_to_array('כתף|צלי', '|')) from unnest(string_to_array('בשר|בקר|אנטריקוט|צלעות|אסאדו|כתף|פולקע|שריר|סינטה|פיקניה|אוסובוקו|נתח|המבורגר|קבב|טחון|כבש|טלה|שייטל|צלי|סטייק|עגל|קציצות', '|')) w
union all select 'frozen', 'icecream', 1, w, w = any(string_to_array('', '|')) from unnest(string_to_array('גלידה|גלידת|גלידות|ארטיק|שלגון|שלגונים|קרטיב', '|')) w
union all select 'frozen', 'pizza', 2, w, w = any(string_to_array('', '|')) from unnest(string_to_array('פיצה|פיצות|בורקס|מאפה|מאפים|בצק|מלאווח|ג''חנון|לחוח|סיגרים|פסטל', '|')) w
union all select 'frozen', 'fish', 3, w, w = any(string_to_array('דג', '|')) from unnest(string_to_array('דג|דגים|סלמון|מושט|אמנון|לברק|בקלה|שרימפס|נסיכת', '|')) w
union all select 'frozen', 'meat', 4, w, w = any(string_to_array('', '|')) from unnest(string_to_array('עוף|בשר|בקר|שניצל|המבורגר|קבב|כרעיים|חזה|שוקיים|פרגית|אנטריקוט|אסאדו|נקניק|קציצות|הודו', '|')) w
union all select 'frozen', 'veg', 5, w, w = any(string_to_array('', '|')) from unnest(string_to_array('ירקות|אפונה|שעועית|תירס|ברוקולי|כרובית|תרד|צ''יפס|תפוחי אדמה|במיה|ארטישוק|פירות|תות', '|')) w
union all select 'pantry', 'breakfast', 1, w, w = any(string_to_array('', '|')) from unnest(string_to_array('קורנפלקס|דגני בוקר|גרנולה|שיבולת|קוואקר|מוזלי', '|')) w
union all select 'pantry', 'spreads', 2, w, w = any(string_to_array('', '|')) from unnest(string_to_array('ממרח|ממרחים|ריבה|דבש|נוטלה|סילאן|חלבה|טחינה|חמאת בוטנים', '|')) w
union all select 'pantry', 'oils', 3, w, w = any(string_to_array('', '|')) from unnest(string_to_array('שמן', '|')) w
union all select 'pantry', 'rice_pasta', 4, w, w = any(string_to_array('פנה', '|')) from unnest(string_to_array('אורז|פסטה|ספגטי|פתיתים|אטריות|נודלס|מקרוני|לזניה|ניוקי|פנה|פוזילי|קוסקוס', '|')) w
union all select 'pantry', 'baking', 5, w, w = any(string_to_array('', '|')) from unnest(string_to_array('קמח|סוכר|שמרים|אבקת אפיה|וניל|קקאו|ג''לי|ג''לטין|ממתיק|סוכרזית|קורנפלור|פודינג', '|')) w
union all select 'pantry', 'spices', 6, w, w = any(string_to_array('', '|')) from unnest(string_to_array('תבלין|תבלינים|תבליני|מלח|פלפל|פפריקה|כמון|כורכום|קינמון|אורגנו|רוטב|רטבים|קטשופ|מיונז|חרדל|חומץ|סחוג|אריסה|חזרת|זעתר|מרק|ראס|תיבול|ציפורן', '|')) w
union all select 'pantry', 'canned', 7, w, w = any(string_to_array('זית', '|')) from unnest(string_to_array('שימורי|שימור|קופסת|רסק|זיתים|זית|חמוצים|כבושים|מלפפונים|לפתניה|לפתניות', '|')) w
union all select 'pantry', 'legumes', 8, w, w = any(string_to_array('פול', '|')) from unnest(string_to_array('עדשים|שעועית|חומוס|גרגרי|בורגול|קינואה|כוסמת|גריסים|פול|אפונה|פשתן|צ''יה|שומשום|זרעי', '|')) w
union all select 'drinks', 'coffee_tea', 1, w, w = any(string_to_array('תה', '|')) from unnest(string_to_array('קפה|נס קפה|נסקפה|נספרסו|קפסולות|תה|חליטת', '|')) w
union all select 'drinks', 'wine', 2, w, w = any(string_to_array('יין', '|')) from unnest(string_to_array('יין|יינות|קברנה|מרלו|שרדונה|שמפניה', '|')) w
union all select 'drinks', 'alcohol', 3, w, w = any(string_to_array('ליקר|רום', '|')) from unnest(string_to_array('בירה|וודקה|ויסקי|וויסקי|ערק|ליקר|קוניאק|רום|ג''ין|טקילה', '|')) w
union all select 'drinks', 'water', 4, w, w = any(string_to_array('מים|מי', '|')) from unnest(string_to_array('מים|מי|נביעות|סודה', '|')) w
union all select 'drinks', 'soft', 5, w, w = any(string_to_array('', '|')) from unnest(string_to_array('משקה|משקאות|מיץ|קולה|קוקה|ספרייט|פאנטה|נקטר|תפוזינה|פריגת|שוופס|שוויפס|סיידר|טרופית|פיוז|רד בול|לימונדה|סירופ|פטל|ספרינג|מלטי', '|')) w
union all select 'snacks', 'nuts', 1, w, w = any(string_to_array('', '|')) from unnest(string_to_array('בוטנים|בוטן|קשיו|פיסטוק|פקאן|גרעינים|גרעיני|פיצוחים|שקדים|אגוזים|אגוזי', '|')) w
union all select 'snacks', 'cookies', 2, w, w = any(string_to_array('ופל', '|')) from unnest(string_to_array('עוגיות|עוגייה|עוגיה|וופל|ופלים|ופל|ביסקוויט|ביסקויט|מקופלת|אוראו|פתי בר', '|')) w
union all select 'snacks', 'salty', 3, w, w = any(string_to_array('', '|')) from unnest(string_to_array('במבה|ביסלי|צ''יפס|ציפס|צ''יטוס|דוריטוס|בייגלה|בייגלך|קרקר|קרקרים|פרינגלס|פופקורן|תפוצ''יפס|תפוציפס|אפרופו', '|')) w
union all select 'snacks', 'sweets', 4, w, w = any(string_to_array('', '|')) from unnest(string_to_array('שוקולד|סוכריות|סוכריה|סוכריית|ממתק|ממתקים|מסטיק|מרשמלו|גומי|טופי|מרציפן|לוקום|חלבה|לקקן|בונבוניירה|קינדר|טוויקס|קיטקט|פררו|ליקריץ|כיף כף|פסק זמן|קליק', '|')) w
union all select 'cleaning', 'laundry', 1, w, w = any(string_to_array('', '|')) from unnest(string_to_array('כביסה|פרסיל|אריאל|בדין|לנור|כדוריות', '|')) w
union all select 'cleaning', 'dishes', 2, w, w = any(string_to_array('', '|')) from unnest(string_to_array('נוזל כלים|סבון כלים|ג''ל כלים|מדיח|פיירי|ספוג|ספוגים', '|')) w
union all select 'cleaning', 'paper', 3, w, w = any(string_to_array('', '|')) from unnest(string_to_array('נייר טואלט|מגבות נייר|מגבת נייר|ממחטות|טישו', '|')) w
union all select 'cleaning', 'electric', 4, w, w = any(string_to_array('', '|')) from unnest(string_to_array('סוללות|סוללה|נורה|נורת|כבל|מטען|אוזניות|מאוורר|מיקסר|בלנדר|מגהץ|מייבש|טוסטר|תנור|מיקרוגל|שואב|קומקום|מכונת', '|')) w
union all select 'cleaning', 'kitchen', 5, w, w = any(string_to_array('סיר|כוס|מאג|מגש|כף|נר', '|')) from unnest(string_to_array('צלחת|קערה|קערת|קערית|סיר|סירים|מחבת|תבנית|תבניות|כוס|כוסות|ספל|מאג|מסננת|קרש|מגש|מכסה|מיכל|צנצנת|קופסה|קופסא|קופסאות|סכין|סכינים|מזלג|כף|כפות|כפית|מצקת|מספריים|קולפן|פומפיה|מלקחיים|קנקן|מיחם|נר|נרות|פתיל|חנוכיה|חנוכייה|פמוט|מצית|גפרורים|שטיח|כרית|כריות|מגבת|מגבות|סדין|מטריה', '|')) w
union all select 'cleaning', 'home', 6, w, w = any(string_to_array('מגב|דלי', '|')) from unnest(string_to_array('אקונומיקה|ניקוי|מנקה|מסיר|רצפה|רצפות|סנו|כלור|מגב|מטאטא|דלי|שקיות אשפה|שקית אשפה|שקיות זבל|מטהר|מבשם|מרסס|קוטל|כפפות|מטלית|מטליות', '|')) w
union all select 'care', 'feminine', 1, w, w = any(string_to_array('', '|')) from unnest(string_to_array('תחבושות|תחבושת|טמפון|טמפונים|פדים|אולוויז', '|')) w
union all select 'care', 'shaving', 2, w, w = any(string_to_array('', '|')) from unnest(string_to_array('תער|סכין גילוח|סכיני גילוח|קצף גילוח|קרם גילוח|ג''ילט', '|')) w
union all select 'care', 'teeth', 3, w, w = any(string_to_array('', '|')) from unnest(string_to_array('משחת שיניים|מברשת שיניים|מברשות שיניים|מי פה|קולגייט|סנסודיין|חוט דנטלי', '|')) w
union all select 'care', 'hair', 4, w, w = any(string_to_array('', '|')) from unnest(string_to_array('שמפו|מרכך|מסכה לשיער|צבע לשיער|ספריי לשיער|ג''ל לשיער|פנטן|שיער', '|')) w
union all select 'care', 'makeup', 5, w, w = any(string_to_array('לק', '|')) from unnest(string_to_array('איפור|לק|שפתון|שפתונים|מסקרה|קונסילר|מייק|פודרה|סומק|גלוס|ליפגלוס|ליפסטיק|תוחם|אייליינר|צללית|טיינט|פריימר|ברונזר|היילייטר|עפרון שפתיים|עפרון עיניים|עיפרון', '|')) w
union all select 'care', 'perfume', 6, w, w = any(string_to_array('דאו', '|')) from unnest(string_to_array('בושם|אדפ|א.ד.פ|אדט|דאודורנט|דאורדורנט|דיאודורנט|רול-און|רקסונה|דאו', '|')) w
union all select 'care', 'vitamins', 7, w, w = any(string_to_array('', '|')) from unnest(string_to_array('ויטמין|תוסף תזונה|אקמול|נורופן|אדויל|פלסטר|פלסטרים', '|')) w
union all select 'care', 'bath', 8, w, w = any(string_to_array('', '|')) from unnest(string_to_array('סבון|תרחיץ|ג''ל רחצה|קרם|תחליב|מגבונים|מגבוני|צמר גפן', '|')) w
union all select 'baby', 'diapers', 1, w, w = any(string_to_array('', '|')) from unnest(string_to_array('חיתול|חיתולי|טיטולים|האגיס|פמפרס|מגבונים|מגבוני', '|')) w
union all select 'baby', 'food', 2, w, w = any(string_to_array('', '|')) from unnest(string_to_array('מטרנה|סימילאק|נוטרילון|תמ"ל|דייסת|מחית|פורמולה', '|')) w
union all select 'baby', 'pacifier', 3, w, w = any(string_to_array('', '|')) from unnest(string_to_array('מוצץ|מוצצים|בקבוק|פטמה|פטמות', '|')) w
union all select 'disposable', 'cutlery', 1, w, w = any(string_to_array('', '|')) from unnest(string_to_array('מזלגות|כפיות|סכינים|סכו"ם|כפות', '|')) w
union all select 'disposable', 'napkins', 2, w, w = any(string_to_array('', '|')) from unnest(string_to_array('מפיות|מפית', '|')) w
union all select 'disposable', 'baking_paper', 3, w, w = any(string_to_array('', '|')) from unnest(string_to_array('נייר אפיה|נייר אפייה|נייר כסף|רדיד|תבנית אלומיניום|תבניות אלו|ניילון נצמד', '|')) w
union all select 'disposable', 'bags', 4, w, w = any(string_to_array('', '|')) from unnest(string_to_array('שקיות|שקית', '|')) w
union all select 'disposable', 'plates', 5, w, w = any(string_to_array('כוס', '|')) from unnest(string_to_array('צלחות|צלחת|כוסות|כוס|קערות|מגשי|קשיות|קשית', '|')) w
on conflict do nothing;

create or replace function price_v2.rebuild_subcategory_patterns() returns void language sql set search_path to '' as $$
  delete from price_v2.subcategory_patterns where true;
  insert into price_v2.subcategory_patterns
  select category, priority, min(sub), '(^|[^א-תA-Za-z])(' || string_agg(
      case when exact then '' else '[והלבשכ]?' end ||
      regexp_replace(word, '([.*+?^${}()|\[\]\\])', '\\\1', 'g') || case when exact then '($|[^א-תA-Za-z])' else '' end,
      '|' order by length(word) desc) || ')'
  from price_v2.subcategory_rules group by category, priority;
$$;
select price_v2.rebuild_subcategory_patterns();

-- null for a category without sub-categories
create or replace function price_v2.classify_sub(p_name text, p_category text) returns text language sql stable set search_path to '' as $$
  select case when not exists (select 1 from price_v2.subcategories s where s.category = p_category) then null
    else coalesce((select sp.sub from price_v2.subcategory_patterns sp
                   where sp.category = p_category and regexp_replace(p_name, 'ב?טעם\s+\S+(\s+ו\S+)?', ' ', 'g') ~ sp.pattern
                   order by sp.priority limit 1), 'other') end;
$$;

alter table price_v2.product_category add column if not exists sub text;
alter table price_v2.products add column if not exists sub text;

update price_v2.product_category pc set sub = price_v2.classify_sub(p.name, pc.category)
from price_v2.products p where p.scope = pc.scope and p.code = pc.code;

create or replace function price_v2.sync_product_category(p_run integer default null) returns void language sql set search_path to '' as $$
  update price_v2.products p set category = pc.category, sub = pc.sub
  from price_v2.product_category pc
  where pc.scope = p.scope and pc.code = p.code
    and (p.category is distinct from pc.category or p.sub is distinct from pc.sub)
    and (p_run is null or exists (select 1 from price_v2.chain_items ci where ci.run_id = p_run and ci.product_id = p.product_id));
$$;
select price_v2.sync_product_category();
create index if not exists products_category_sub on price_v2.products ((coalesce(category,'other')), (coalesce(sub,'other')), name, product_id);

create or replace function price_v2.refresh_categories(p_run integer default null) returns integer
language plpgsql set search_path to '' set statement_timeout to '300s' as $$
declare n integer;
begin
  insert into price_v2.product_category (scope, code, category, sub)
  select p.scope, p.code, c.cat, price_v2.classify_sub(p.name, c.cat)
  from price_v2.products p cross join lateral (select price_v2.classify(p.name) cat) c
  where (p_run is null or exists (select 1 from price_v2.chain_items ci where ci.run_id = p_run and ci.product_id = p.product_id))
  on conflict (scope, code) do update set category = excluded.category, sub = excluded.sub, updated_at = now()
  where not price_v2.product_category.manual
    and (price_v2.product_category.category, coalesce(price_v2.product_category.sub, '')) <> (excluded.category, coalesce(excluded.sub, ''));
  get diagnostics n = row_count;
  perform price_v2.sync_product_category(p_run);
  return n;
end $$;

create or replace function public.price_v2_refresh_categories() returns jsonb
language plpgsql security definer set search_path to '' set statement_timeout to '300s' as $$
declare n integer;
begin
  insert into price_v2.product_category (scope, code, category, sub)
  select p.scope, p.code, c.cat, price_v2.classify_sub(p.name, c.cat)
  from price_v2.products p cross join lateral (select price_v2.classify(p.name) cat) c
  where not exists (select 1 from price_v2.product_category pc where pc.scope = p.scope and pc.code = p.code)
  on conflict (scope, code) do nothing;
  get diagnostics n = row_count;
  perform price_v2.sync_product_category();
  return jsonb_build_object('classified', n);
end $$;

create or replace function public.price_v2_categories() returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('category', c.category, 'label', c.label,
    'subs', coalesce((select jsonb_agg(jsonb_build_object('sub', s.sub, 'label', s.label) order by s.sort)
                      from price_v2.subcategories s where s.category = c.category), '[]'::jsonb)) order by c.sort), '[]'::jsonb)
  from price_v2.categories c;
$$;

-- catalog and total: optional sub-category filter p_subcategory
do $do$
declare def text;
begin
  def := pg_get_functiondef('public.price_v2_catalog(text,text,text,text,text,text,integer,integer,text)'::regprocedure);
  def := replace(def, $q$p_category text DEFAULT ''::text)$q$, $q$p_category text DEFAULT ''::text, p_subcategory text DEFAULT ''::text)$q$);
  def := replace(def, $q$coalesce(p_category,'') cat,$q$, $q$coalesce(p_category,'') cat, coalesce(p_subcategory,'') subcat,$q$);
  def := replace(def, $q$and (a.cat = '' or coalesce(p.category, 'other') = a.cat)$q$,
                      $q$and (a.cat = '' or coalesce(p.category, 'other') = a.cat)
   and (a.subcat = '' or coalesce(p.sub, 'other') = a.subcat)$q$);
  def := replace(def, $q$'category', coalesce(p.category, 'other'),$q$, $q$'category', coalesce(p.category, 'other'), 'subcategory', p.sub,$q$);
  if position('a.subcat' in def) = 0 or position('''subcategory''' in def) = 0 then raise exception 'catalog not replaced'; end if;
  drop function public.price_v2_catalog(text,text,text,text,text,text,integer,integer,text);
  execute def;

  def := pg_get_functiondef('public.price_v2_total(text,text,text,text,text,text,text)'::regprocedure);
  def := replace(def, $q$p_category text DEFAULT ''::text)$q$, $q$p_category text DEFAULT ''::text, p_subcategory text DEFAULT ''::text)$q$);
  def := replace(def, $q$coalesce(p_category,'') cat,$q$, $q$coalesce(p_category,'') cat, coalesce(p_subcategory,'') subcat,$q$);
  def := replace(def, $q$and (a.cat = '' or coalesce(p.category, 'other') = a.cat);$q$,
                      $q$and (a.cat = '' or coalesce(p.category, 'other') = a.cat)
and (a.subcat = '' or coalesce(p.sub, 'other') = a.subcat);$q$);
  if position('a.subcat' in def) = 0 then raise exception 'total not replaced'; end if;
  drop function public.price_v2_total(text,text,text,text,text,text,text);
  execute def;
end $do$;
grant execute on function public.price_v2_catalog(text,text,text,text,text,text,integer,integer,text,text) to anon, authenticated, service_role;
grant execute on function public.price_v2_total(text,text,text,text,text,text,text,text) to anon, authenticated, service_role;

-- administration
drop function public.price_v2_admin_products(text,text,text,text,integer,integer);
create function public.price_v2_admin_products(p_secret text, p_query text default '', p_category text default '',
  p_manual text default '', p_offset integer default 0, p_limit integer default 50, p_subcategory text default '')
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare q text := btrim(coalesce(p_query, '')); lim integer := least(greatest(coalesce(p_limit, 50), 1), 200);
  off integer := greatest(coalesce(p_offset, 0), 0); result jsonb;
begin
  if not price_v2.admin_ok(p_secret) then raise exception 'forbidden'; end if;
  with live as (
    select distinct ci.product_id from price_v2.chain_items ci join price_v2.chains c on c.active_run = ci.run_id
  ), rows as (
    select p.product_id, p.scope, p.code, p.name, p.manufacturer,
      coalesce(pc.category, 'other') category, pc.sub, coalesce(pc.manual, false) manual
    from price_v2.products p join live using (product_id)
    left join price_v2.product_category pc on pc.scope = p.scope and pc.code = p.code
    where (q = '' or p.name ilike '%' || q || '%' or (p.scope = '' and p.code = ltrim(q, '0')))
      and (coalesce(p_category, '') = '' or coalesce(pc.category, 'other') = p_category)
      and (coalesce(p_subcategory, '') = '' or coalesce(pc.sub, 'other') = p_subcategory)
      and (coalesce(p_manual, '') = '' or coalesce(pc.manual, false) = (p_manual = 'manual'))
  ), page as (
    select * from rows order by name, product_id limit lim offset off
  )
  select jsonb_build_object(
    'total', (select count(*) from rows),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'scope', g.scope, 'code', g.code,
        'barcode', case when g.scope = '' then g.code else split_part(g.code, ':', 2) end,
        'name', g.name, 'manufacturer', g.manufacturer, 'category', g.category, 'subcategory', g.sub, 'manual', g.manual,
        'chains', (select jsonb_agg(distinct c.name) from price_v2.chain_items ci join price_v2.chains c on c.active_run = ci.run_id
                   where ci.product_id = g.product_id)) order by g.name, g.product_id) from page g), '[]'::jsonb))
  into result;
  return result;
end $$;

-- p_subcategory empty: the sub-category is chosen automatically inside the new category
drop function public.price_v2_admin_set_category(text,jsonb,text);
create function public.price_v2_admin_set_category(p_secret text, p_items jsonb, p_category text, p_subcategory text default '')
returns jsonb language plpgsql security definer set search_path to '' as $$
declare n integer; s text := nullif(btrim(coalesce(p_subcategory, '')), '');
begin
  if not price_v2.admin_ok(p_secret) then raise exception 'forbidden'; end if;
  if not exists (select 1 from price_v2.categories where category = p_category) then raise exception 'unknown category'; end if;
  if s is not null and not exists (select 1 from price_v2.subcategories where category = p_category and sub = s) then
    raise exception 'unknown sub-category'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 500 then raise exception 'bad items'; end if;
  insert into price_v2.product_category (scope, code, category, sub, manual, updated_at)
  select p.scope, p.code, p_category, coalesce(s, price_v2.classify_sub(p.name, p_category)), true, now()
  from jsonb_array_elements(p_items) x
  join price_v2.products p on p.scope = coalesce(x->>'scope', '') and p.code = x->>'code'
  on conflict (scope, code) do update set category = excluded.category, sub = excluded.sub, manual = true, updated_at = now();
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
  update price_v2.product_category pc set category = c.cat, sub = price_v2.classify_sub(p.name, c.cat), manual = false, updated_at = now()
  from price_v2.products p cross join lateral (select price_v2.classify(p.name) cat) c, jsonb_array_elements(p_items) x
  where p.scope = pc.scope and p.code = pc.code and pc.scope = coalesce(x->>'scope', '') and pc.code = x->>'code';
  get diagnostics n = row_count;
  perform price_v2.sync_product_category();
  return jsonb_build_object('updated', n);
end $$;

revoke all on function public.price_v2_admin_products(text,text,text,text,integer,integer,text) from public;
revoke all on function public.price_v2_admin_set_category(text,jsonb,text,text) from public;
grant execute on function public.price_v2_admin_products(text,text,text,text,integer,integer,text) to anon, service_role;
grant execute on function public.price_v2_admin_set_category(text,jsonb,text,text) to anon, service_role;

-- A word ending in a Hebrew final letter (ך ם ן ף ץ) also matches its longer forms: "רימון" finds "רימונים".
create or replace function price_v2.word_pattern(p_word text, p_exact boolean) returns text language sql immutable set search_path to '' as $$
  select case when p_exact then '' else '[והלבשכ]?' end
    || case when not p_exact and right(p_word, 1) in ('ך','ם','ן','ף','ץ')
         then regexp_replace(left(p_word, -1), '([.*+?^${}()|\[\]\\])', '\\\1', 'g')
              || '[' || right(p_word, 1) || translate(right(p_word, 1), 'ךםןףץ', 'כמנפצ') || ']'
         else regexp_replace(p_word, '([.*+?^${}()|\[\]\\])', '\\\1', 'g') end
    || case when p_exact then '($|[^א-תA-Za-z])' else '' end;
$$;
create or replace function price_v2.rebuild_category_patterns() returns void language sql set search_path to '' as $$
  delete from price_v2.category_patterns where true;
  insert into price_v2.category_patterns
  select priority, min(category), '(^|[^א-תA-Za-z])(' || string_agg(price_v2.word_pattern(word, exact), '|' order by length(word) desc) || ')'
  from price_v2.category_rules group by priority;
$$;
create or replace function price_v2.rebuild_subcategory_patterns() returns void language sql set search_path to '' as $$
  delete from price_v2.subcategory_patterns where true;
  insert into price_v2.subcategory_patterns
  select category, priority, min(sub), '(^|[^א-תA-Za-z])(' || string_agg(price_v2.word_pattern(word, exact), '|' order by length(word) desc) || ')'
  from price_v2.subcategory_rules group by category, priority;
$$;
insert into price_v2.subcategory_rules (category, sub, priority, word, exact) values
 ('dairy','cheese',1,'טל העמק',false), ('dairy','cheese',1,'נעם',true), ('dairy','cheese',1,'חריץ',false), ('dairy','cheese',1,'צהובה',false)
on conflict do nothing;
insert into price_v2.category_rules (priority, category, word, exact) values (90, 'drinks', 'פחית', false), (90, 'drinks', 'פחיות', false) on conflict do nothing;
select price_v2.rebuild_category_patterns();
select price_v2.rebuild_subcategory_patterns();
select price_v2.refresh_categories();
