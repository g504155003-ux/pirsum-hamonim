import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

/**
 * decomposePrices
 * בכל ריצה: מטפל בכמה סניפים ברצף עד שנגמר הזמן (MAX_RUNTIME_MS).
 * בין סניף לסניף: 2 שניות מנוחה.
 * תוצאה: ~5-6 סניפים לריצה → 418 סניפים נגמרים ב-~6 שעות.
 */

const APP_HOST = 'app--68bc9c6dd094981d49282e0d.base44.app';
const CHAIN = 'shufersal';
const PAGE_SIZE = 200;
const MAX_RUNTIME_MS = 2.5 * 60 * 1000; // 2.5 דקות — נשארים רחוק מה-3 דקות timeout
const SLEEP_BETWEEN_BRANCHES_MS = 2000;
const SLEEP_BETWEEN_PAGES_MS = 300;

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

async function processBranch(base44, meta) {
  const bid = String(meta.branch_id);
  console.log(`[decompose] branch ${bid}`);

  // שלוף prices_data המלא
  const [full] = await retry(() =>
    base44.asServiceRole.entities.GroceryBranch.filter({ branch_id: bid }, 'branch_id', 1)
  );

  if (!full?.prices_data) {
    await retry(() => base44.asServiceRole.entities.GroceryBranch.update(meta.id, { prices_decomposed_at: new Date().toISOString() }));
    return { branch_id: bid, skipped: true, created: 0 };
  }

  let items;
  try { items = JSON.parse(full.prices_data); } catch {
    return { branch_id: bid, error: 'invalid JSON', created: 0 };
  }

  if (!Array.isArray(items) || !items.length) {
    await retry(() => base44.asServiceRole.entities.GroceryBranch.update(meta.id, { prices_decomposed_at: new Date().toISOString() }));
    return { branch_id: bid, empty: true, created: 0 };
  }

  console.log(`[decompose] [${bid}] ${items.length} items`);

  const now = new Date().toISOString();
  const priceDate = full.prices_data_updated_at || now;
  const subChain = full.sub_chain || 'שופרסל';

  // בנה map barcode → item
  const newPrices = new Map();
  for (const it of items) {
    if (it.b && it.p) newPrices.set(String(it.b), it);
  }

  const allBarcodes = [...newPrices.keys()];
  let created = 0;

  for (let i = 0; i < allBarcodes.length; i += PAGE_SIZE) {
    const pageBarcodes = allBarcodes.slice(i, i + PAGE_SIZE);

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
        } catch { /* קיים — מתעלם */ }
        await sleep(50);
      }
    }

    await sleep(SLEEP_BETWEEN_PAGES_MS);
  }

  await retry(() => base44.asServiceRole.entities.GroceryBranch.update(meta.id, { prices_decomposed_at: now }));
  console.log(`[decompose] [${bid}] done: created=${created}`);
  return { branch_id: bid, created };
}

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

  const startTime = Date.now();
  const results = [];

  try {
    while (true) {
      // בדוק אם נשאר מספיק זמן (לפחות 45 שניות לסניף נוסף)
      if (Date.now() - startTime > MAX_RUNTIME_MS - 45000) {
        console.log(`[decompose] stopping — time limit approaching, processed ${results.length} branches`);
        break;
      }

      // שלוף את הסניף הבא שצריך טיפול
      const candidates = await retry(() =>
        base44.asServiceRole.entities.GroceryBranch.filter(
          { chain_id: CHAIN, is_active: true }, 'prices_data_updated_at', 50
        )
      );

      const meta = candidates.find(b => {
        if (!b.prices_data_updated_at) return false;
        if (!b.prices_decomposed_at) return true;
        return new Date(b.prices_data_updated_at) > new Date(b.prices_decomposed_at);
      });

      if (!meta) {
        console.log(`[decompose] all branches up to date`);
        break;
      }

      const result = await processBranch(base44, meta);
      results.push(result);

      // 2 שניות מנוחה בין סניפים
      if (Date.now() - startTime <= MAX_RUNTIME_MS - 45000) {
        await sleep(SLEEP_BETWEEN_BRANCHES_MS);
      }
    }

    return Response.json({
      done: true,
      processed: results.length,
      elapsed_ms: Date.now() - startTime,
      results
    });

  } catch (e) {
    console.error(e.message);
    return Response.json({ error: e.message, processed: results.length, results }, { status: 500 });
  }
});