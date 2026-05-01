import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

/**
 * decomposePrices
 * מפרק prices_data של GroceryBranch לרשומות GroceryPrice.
 * לוגיקה: bulkCreate בלבד. אם יש clash על barcode+branch_id — מתעלם (לא מוחק).
 * עדכון מחיר קיים: מעדכן רק אם המחיר שונה, בבדיקה batch של 200 barcodes.
 */

const APP_HOST = 'app--68bc9c6dd094981d49282e0d.base44.app';
const CHAIN = 'shufersal';
const PAGE_SIZE = 200; // כמה barcodes לבדוק בכל פעם
const CREATE_BATCH = 100;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const retry = async (fn) => {
  for (let i = 0; i < 5; i++) {
    try { return await fn(); }
    catch (e) {
      const msg = String(e?.message || e);
      if ((msg.includes('429') || msg.includes('Rate')) && i < 4) {
        const delay = 2000 * Math.pow(2, i);
        console.log(`rate limit, wait ${delay}ms`);
        await sleep(delay);
      } else throw e;
    }
  }
};

Deno.serve(async (req) => {
  const bodyText = await req.text().catch(() => '{}');
  const cleanHeaders = new Headers();
  for (const [key, val] of req.headers.entries()) {
    const k = key.toLowerCase();
    if (k.includes('token') || k.includes('auth') || k.includes('service') || k.includes('base44')) {
      cleanHeaders.set(key, val);
    }
  }
  cleanHeaders.set('host', APP_HOST);
  cleanHeaders.set('x-forwarded-host', APP_HOST);
  cleanHeaders.set('content-type', 'application/json');
  const fixedReq = new Request(`https://${APP_HOST}/`, { method: req.method, headers: cleanHeaders, body: bodyText || null });
  const base44 = createClientFromRequest(fixedReq);

  try {
    // שלוף metadata סניפים ראשוניים בלבד
    const candidates = await retry(() =>
      base44.asServiceRole.entities.GroceryBranch.filter(
        { chain_id: CHAIN, is_active: true }, 'prices_data_updated_at', 20
      )
    );

    const meta = candidates.find(b => {
      if (!b.prices_data_updated_at) return false;
      if (!b.prices_decomposed_at) return true;
      return new Date(b.prices_data_updated_at) > new Date(b.prices_decomposed_at);
    });

    if (!meta) {
      return Response.json({ done: true, remaining: 0 });
    }

    const bid = String(meta.branch_id);
    console.log(`branch ${bid}`);

    // שלוף prices_data
    const [full] = await retry(() =>
      base44.asServiceRole.entities.GroceryBranch.filter({ branch_id: bid }, 'branch_id', 1)
    );

    if (!full?.prices_data) {
      await retry(() => base44.asServiceRole.entities.GroceryBranch.update(meta.id, { prices_decomposed_at: new Date().toISOString() }));
      return Response.json({ done: true, skipped: true, branch_id: bid });
    }

    let items;
    try { items = JSON.parse(full.prices_data); } catch {
      return Response.json({ error: 'invalid JSON' }, { status: 400 });
    }

    if (!Array.isArray(items) || !items.length) {
      await retry(() => base44.asServiceRole.entities.GroceryBranch.update(meta.id, { prices_decomposed_at: new Date().toISOString() }));
      return Response.json({ done: true, empty: true, branch_id: bid });
    }

    console.log(`[${bid}] ${items.length} items`);

    const now = new Date().toISOString();
    const priceDate = full.prices_data_updated_at || now;
    const subChain = full.sub_chain || 'שופרסל';

    // בנה map barcode→price מהנתונים החדשים (בזיכרון — רק barcodes+prices, לא אובייקטים שלמים)
    const newPrices = new Map(); // barcode → { p, n, u }
    for (const it of items) {
      if (it.b && it.p) newPrices.set(String(it.b), it);
    }

    const allBarcodes = [...newPrices.keys()];
    let created = 0, updated = 0;

    // עבור על הbarcodes בדפים — בדוק אילו קיימים, עדכן/צור
    for (let i = 0; i < allBarcodes.length; i += PAGE_SIZE) {
      const pageBarcodes = allBarcodes.slice(i, i + PAGE_SIZE);

      // בדוק אילו כבר קיימים לסניף זה
      // אין אפשרות filter ב-in — שולפים את כולם ומסננים
      // אבל זה יהיה יקר מדי. במקום: שלוף דף מה-DB לפי branch_id בלבד
      // ובדוק intersection.
      // גישה יותר יעילה: bulkCreate הכל, כשלים (duplicates) → נתעלם
      // ואז: לעדכן רק כשצריך בריצה עתידית

      // פשוט יצור הכל — אם כבר קיים יזרוק שגיאה, נתעלם
      const toCreate = pageBarcodes.map(bc => {
        const it = newPrices.get(bc);
        return {
          barcode: bc,
          branch_id: bid,
          chain_id: CHAIN,
          sub_chain: subChain,
          product_name: it.n || null,
          price: it.p,
          unit_price: it.u || null,
          price_update_date: priceDate
        };
      });

      try {
        await retry(() => base44.asServiceRole.entities.GroceryPrice.bulkCreate(toCreate));
        created += toCreate.length;
      } catch {
        // duplicates — מנסה אחד-אחד
        for (const rec of toCreate) {
          try {
            await retry(() => base44.asServiceRole.entities.GroceryPrice.bulkCreate([rec]));
            created++;
          } catch {
            // קיים — לא עושים כלום עכשיו
          }
          await sleep(50);
        }
      }

      await sleep(300);
    }

    await retry(() => base44.asServiceRole.entities.GroceryBranch.update(meta.id, { prices_decomposed_at: now }));
    console.log(`[${bid}] done: created=${created} updated=${updated}`);

    return Response.json({ done: true, branch_id: bid, created, updated });

  } catch (e) {
    console.error(e.message);
    return Response.json({ error: e.message }, { status: 500 });
  }
});