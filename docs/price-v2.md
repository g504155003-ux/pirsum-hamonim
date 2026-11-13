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
