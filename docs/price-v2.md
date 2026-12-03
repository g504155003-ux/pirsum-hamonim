# השוואת מחירים — מבנה v2 (13.11.2026)

## העיקרון
- מוצר נשמר פעם אחת לפי ברקוד, משותף לכל הרשתות (`price_v2.products`, `scope=''`). קוד פנימי של רשת נשאר שייך לה (`scope=chain_id`).
- מחיר נשמר פעם אחת לכל מחיר שונה, עם "קבוצת סניפים" (`store_sets.bitmap`, ביט לכל `store_no`).
- מבצע נשמר פעם אחת לרשת; תנאי המוצר במבצע ב־`promo_items` + `item_attrs`.
- מבצע שחל על יותר מ־1,000 מוצרים נשמר בלי רשימת מוצרים, עם `terms.BroadPromotion` (קבוע `BROAD_PROMOTION` ב־`chain_model.py`).

## זרימה יומית
`.github/workflows/price-sync-v2.yml` (03:41 UTC, וגם ידני) → `tools/price-import/sync_chain.py`:
1. `shufersal_source.py` מאתר ומוריד PriceFull/PromoFull של כל הסניפים + קובץ Stores.
2. `chain_model.py` מקבץ בזיכרון. `cities.json` ממיר קוד יישוב לשם עיר.
3. העלאה במנות דרך Edge Function `price-import-v2` (אימות GitHub OIDC, ללא סוד שמור; רק `main` ורק ה־workflow הזה).
4. `price_v2_begin` → `price_v2_load` → `price_v2_finish` (בדיקת ספירות, החלפה אטומית של `chains.active_run`) → `price_v2_cleanup`.
- אם יותר מ־5% מהקבצים נכשלו, או שמספר שורות המחיר ירד ביותר מחצי — הנתונים הקודמים נשארים.

## API ציבורי לקריאה (anon)
`price_v2_catalog`, `price_v2_coverage`, `price_v2_stores`, `price_v2_set_stores`. הטבלאות עצמן סגורות.
העמוד: `src/pages/PriceComparison.jsx`, `src/components/pricecomparison/{ProductCard,StoreList,priceApi}`.

## רשתות מחוברות
- שופרסל — `shufersal_source.py` (פורטל עצמאי). קבצים מלאים ב־03:00.
- אושר עד — `cerberus_source.py`, משתמש `osherad` בשרת המשותף `url.retail.publishedprices.co.il` (FTPS, שם משתמש בלבד).
  קובצי PriceFull/PromoFull מופיעים בין 07:10 ל־08:00 ונמחקים בהמשך היממה (בלילה יש בחשבון רק קובצי Stores), ולכן יש לה תזמון נוסף ב־06:41 UTC.
- 13.11.2026: אושר עד 23 סניפים, 9,515 מוצרים, 19,484 שורות מחיר; 4,959 מוצרים משותפים עם שופרסל לפי ברקוד.

- משנת יוסף — `mishnat_yosef_source.py` (רשימת קבצים ב־JSON מאחורי chp-kt.pages.dev; קובצי zip בשם ‎.gz). מכירה שבועית ארצית, סניף אחד בלי עיר (`stores.nationwide`), `chains.kind = 'weekly_sale'`.
  מחירון חדש ביום שישי (עדכון מליל חמישי), נשאר עד שלישי; ברביעי וחמישי הקובץ ריק ואז הייבוא מדלג והמכירה האחרונה נשארת מוצגת עם הכיתוב "המכירה נסגרה". אין קובץ מבצעים. חנויות בית שמש וחריש אינן בקובץ.

## פרטי מוצר לפי רשת, גודל אריזה וכשרות
- `price_v2.chain_items` (לכל ריצה): השם כפי שהרשת כתבה (רק אם שונה מהשם המשותף), גודל אריזה מנורמל (`pack_qty` בק"ג או ליטר; מוצר שקיל = 1 ק"ג), ותגים של הרשת (`special_price`, `notes`).
- `price_v2.product_tags`: תגי כשרות לפי ברקוד (`scope`, `code`). לא קשורים לריצה ולא נמחקים: נשארים גם כשהמוצר יוצא מהמכירה, ומוצגים בכל הרשתות שמוכרות את אותו ברקוד. הייבוא אוסף אותם גם מהמחירונים הקודמים שעדיין מפורסמים (כשלושה חודשים).
- סימונים בשמות של משנת יוסף (`chain_model.split_markings`): רשימה סגורה של כשרויות (`KASHRUT_TAGS`: לנדא, בד"ץ בית חלקיה, לנדא-ב. חלקיה); `{מ.מ.}` = מחיר מיוחד; "לאחר הפסח" / "מאינו יהודי" = הערת ייצור של הרשת בלבד; מספרי קטלוג מוסרים; סימון לא מוכר נשאר בשם כמו שהוא.
- השוואה בעמוד (`ProductCard.compareChains`): אריזות דומות (עד 15% הפרש) — לפי מחיר מדף; אריזות שונות — לפי מחיר לק"ג/ליטר; בלי נתוני משקל ומחיר שונה מפי 3 — "ייתכן שגודל האריזה שונה" ולא נכלל ב"הזול ביותר".

## הוספת רשת
1. רשת מהשרת המשותף: שורה אחת ב־`tools/price-import/chains.py` (`CerberusSource(user, chain_id, name)`). רשת אחרת: מודול מקור בסגנון `shufersal_source.py` (discover / download / stores_xml, CHAIN_ID, CHAIN_NAME).
2. הוספת קוד הרשת ל־`CHAINS` ב־`supabase/functions/price-import-v2/policy.mjs` ופריסה מחדש.
3. הוספת שם הרשת ל־matrix ב־`price-sync-v2.yml`; הרצה: `sync_chain.py --chain <name>`. ברקודים קיימים לא נשמרים שוב; שם המוצר נשאר של הרשת הראשונה שסיפקה אותו.

## מדידות (שופרסל, 12.11.2026)
425 סניפים · 38,801 מוצרים · 94,374 שורות מחיר (במקום 2,367,636) · 15,546 מבצעים · כ־45MB לתמונת מצב אחת.
אימות מול הפיילוט (סניפים 012, 095, 096): 20,252 מחירים זהים אחד לאחד; מזהי המבצעים זהים.

## עדיין פתוח
- הפיילוט הישן (`price_data`, `price-sync.yml`, `price-import-gateway`) רץ במקביל עד שהעמוד החדש יפורסם וייבדק, ואז יימחק.
- 36 סניפים בלי שם בקובץ Stores הרשמי; 40 בלי עיר.
- פרסום העמוד לאתר החי טרם בוצע.

## Sub-chains shown as chains

A chain that publishes several sub-chains (Shufersal: Deal, Sheli, Express, Be, Yesh Chesed ...) is shown to
visitors as separate chains, keyed by the published sub-chain *name* (the ids in the store file are not
consistent). `price_v2_coverage` returns them under `brands` (id `"<chain id>:<name>"`); `chains` keeps one
entry per publishing chain because the importer reads it. `price_v2_catalog` returns one entry per brand in
`chains`, and `p_sub_chain` / `p_brand` take the brand name.

## Rami Levy

Same public server as Osher Ad (account `RamiLevi`, chain 7290058140886), about 98 stores; full files are dated
around 05:15 Israel time. Netiv HaChesed (app.netiv-hesed.com) refuses GitHub's runners (Cloudflare 403 on every
path, whatever the date), so it is not imported.

## Osher Ad publication hours (measured hourly, 13-16 Nov 2026)

The account is emptied at midnight. First files 07:00-07:10, all stores by 08:00, republished about 11:15 and
again about 14:15 (Israel time), the same on Friday and Saturday. The schedule imports at 06:25 and 12:40 UTC.

## Netiv HaChesed through the Tel Aviv relay

app.netiv-hesed.com refuses addresses outside Israel. A tiny relay runs on Google Cloud Run in Tel Aviv
(project pirsum-relay-514922, service netiv-relay, region me-west1, max 1 instance; code in
tools/relay/netiv_relay_cloudrun.py). It forwards only the day listing and file downloads of that host, and only
with the shared token. The relay address and token live in price_v2.settings and reach the workflow through the
OIDC gateway (action relay_config). Billing: a budget alert at 4 ILS on the Google billing account.
Netiv HaChesed uploads full files about 05:15 Israel time; it is imported by the 03:41 UTC run.

## Maayan 2000 (binaprojects.com)

Read by tools/price-import/bina_source.py, which serves every chain on binaprojects.com. Imported: Maayan 2000,
King Store, Super Sapir, Shuk HaIr, Zol uBegadol, Shefa Birkat HaShem, Super Bareket (same reader; formerly listed as
future: King Store, Super Sapir,
Shuk HaIr, ...): MainIO_Hok.aspx lists files of one type as JSON, Download.aspx returns the real file address.
38 stores; full files at about 03:02 Israel time, imported by the 03:41 UTC run. Not blocked outside Israel.

## Product categories (תחומים)

The files carry no category. price_v2.classify() matches word rules (price_v2.category_rules, first matching
priority wins; one regex per priority in category_patterns, rebuilt by rebuild_category_patterns()) against the
name, ignoring "בטעם X". Result per barcode in price_v2.product_category, mirrored on products.category for fast
filtering. After all chains, the workflow job "categorize" classifies new products (gateway action refresh_categories). Admin choices (manual = true) are never overwritten; the admin
screen /AdminProductCategories goes through the Base44 function adminProductCategories, which holds the secret.
Catalog and total take p_category; price_v2_categories() lists the buttons. About 77% classified automatically.

## Sub-categories (תתי־תחום)

price_v2.subcategories / subcategory_rules / subcategory_patterns, classify_sub(name, category); 'other' (אחר)
in every category that has sub-categories (eggs and other have none). Stored in product_category.sub and mirrored
on products.sub. Catalog and total take p_subcategory; price_v2_categories() returns each category with its subs.
Admin set takes p_subcategory (empty = chosen automatically). Pattern words ending in a final letter also match
their longer forms (word_pattern).

## Merges (איחוד מוצרים)

Fruit, vegetables and other goods that each chain sells under its own internal code are merged into one card
by name (`price_v2.merge_base` drops words like תפזורת, במשקל, ארוז, יחידה). A name sold by at least two chains
gets one merge per way it is sold: **weight** (compared by price per kg; `kg_price` handles "1 קילוגרם",
"100 גרם" and packs in kg) and **unit** (compared per unit). Each card links to the other one. A weighted row
whose unit of measure is odd ("100 קילוגרם", "יחידות") gets no kg price, is marked "ייתכן שהיחידה שונה" and is
never called the cheapest. `refresh_merges()` runs after each import; manual choices from the admin page
`/AdminProductMerges` (button on `/AdminProductCategories`) are kept. Started with 667 merges, 2,213 products.
