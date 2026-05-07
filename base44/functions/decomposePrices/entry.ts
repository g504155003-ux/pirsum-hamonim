import { createClient } from 'npm:@base44/sdk@0.8.27';

/**
 * decomposePrices
 * בכל ריצה: מטפל בכמה סניפים ברצף עד שנגמר הזמן (MAX_RUNTIME_MS).
 * בין סניף לסניף: 2 שניות מנוחה.
 * תוצאה: ~5-6 סניפים לריצה → 418 סניפים נגמרים ב-~6 שעות.
 */

// Build client manually — avoids createClientFromRequest parsing the truncated
// host header sent by EventBridge automations ("-49282e0d.base44.app")
function buildClient(req) {
  const appId = Deno.env.get('BASE44_APP_ID');
  const serviceToken = (req.headers.get('base44-service-authorization') || '').replace('Bearer ', '').trim();
  return createClient({ appId, apiUrl: 'https://app.base44.com', ...(serviceToken ? { serviceToken } : {}) });
}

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
      const isRetriable = msg.includes('429') || msg.includes('Rate') ||
                          msg.includes('403') || msg.includes('502') ||
                          msg.includes('503') || msg.includes('504');
      if (isRetriable && i < 4) {
        const delay = 3000 * Math.pow(2, i); // 3s, 6s, 12s, 24s
        console.log(`transient error (${msg.slice(0, 80)}), wait ${delay}ms`);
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

  // שחרור מיידי של מחרוזת ה-JSON הגולמית — חוסך זיכרון משמעותי
  full.prices_data = null;

  if (!Array.isArray(items) || !items.length) {
    await retry(() => base44.asServiceRole.entities.GroceryBranch.update(meta.id, { prices_decomposed_at: new Date().toISOString() }));
    return { branch_id: bid, empty: true, created: 0 };
  }

  const totalItems = items.length;
  console.log(`[decompose] [${bid}] ${totalItems} items`);

  const now = new Date().toISOString();
  const priceDate = full.prices_data_updated_at || now;
  const subChain = full.sub_chain || 'שופרסל';

  // עיבוד באצ'ים — בכל באצ' בונים רק את ה-PAGE_SIZE רשומות הנוכחיות,
  // מבלי לבנות מראש Map/array ענק של כל המוצרים.
  const seenBarcodes = new Set();
  let created = 0;

  for (let i = 0; i < totalItems; i += PAGE_SIZE) {
    const end = Math.min(i + PAGE_SIZE, totalItems);
    const toCreate = [];

    for (let j = i; j < end; j++) {
      const it = items[j];
      if (!it || !it.b || !it.p) continue;
      const bc = String(it.b);
      if (seenBarcodes.has(bc)) continue; // dedup על ברקודים כפולים בתוך הקובץ
      seenBarcodes.add(bc);

      toCreate.push({
        barcode: bc,
        branch_id: bid,
        chain_id: CHAIN,
        sub_chain: subChain,
        product_name: it.n || null,
        price: it.p,
        unit_price: it.u || null,
        price_update_date: priceDate
      });

      // שחרור הפריט מהמערך — ה-GC יוכל לפנות אותו
      items[j] = null;
    }

    if (toCreate.length) {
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
    }

    // נקה את הבאצ' לפני הבא
    toCreate.length = 0;

    await sleep(SLEEP_BETWEEN_PAGES_MS);
  }

  // שחרור הפניות הגדולות בסוף הסניף
  items = null;
  seenBarcodes.clear();

  await retry(() => base44.asServiceRole.entities.GroceryBranch.update(meta.id, { prices_decomposed_at: now }));
  console.log(`[decompose] [${bid}] done: created=${created}`);
  return { branch_id: bid, created };
}

Deno.serve(async (req) => {
  const base44 = buildClient(req);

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
    const msg = e?.message || String(e);
    const isPlatformDnsBug = msg.includes('ENOTFOUND') || msg.includes('getaddrinfo');
    const isTransient403 = msg.includes('403') || msg.includes('502') || msg.includes('503') || msg.includes('504');
    console.error(`[decompose] error: ${msg.slice(0, 200)} (dns=${isPlatformDnsBug}, transient=${isTransient403})`);

    // אם זו בעיה זמנית של הפלטפורמה (DNS / 403 Cloudflare / 5xx) — מחזירים 200
    // כדי שהאוטומציה לא תסומן ככשלון והעבודה שכבר נעשתה לא תאבד
    if (isPlatformDnsBug || isTransient403) {
      return Response.json({
        skipped: true,
        reason: 'transient platform issue — will retry on next run',
        processed: results.length,
        results
      });
    }

    return Response.json({ error: msg, processed: results.length, results }, { status: 500 });
  }
});