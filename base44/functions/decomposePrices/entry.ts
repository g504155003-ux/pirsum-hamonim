/**
 * decomposePrices — שלב 2: פירוק JSON לישויות GroceryPrice
 *
 * לוגיקה חכמה:
 * - מוצר לא קיים → create
 * - מוצר קיים + מחיר השתנה → update
 * - מוצר קיים + מחיר זהה → skip (לא נוגעים!)
 */
import { createClient } from 'npm:@base44/sdk@0.8.25';

const CHAIN_ID = 'shufersal';
const BRANCHES_PER_RUN = 1;
const FETCH_BATCH = 1000; // כמה רשומות קיימות לשלוף בכל פעם
const SLEEP_MS = 600;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function withRetry(fn, retries = 5, baseDelay = 3000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || String(err).includes('429');
      if (isRL && i < retries - 1) {
        const delay = baseDelay * Math.pow(2, i);
        console.log(`⏳ Rate limit, מחכה ${Math.round(delay / 1000)}s (ניסיון ${i + 1}/${retries})`);
        await sleep(delay);
      } else {
        throw err;
      }
    }
  }
}

/**
 * שולף את כל רשומות GroceryPrice הקיימות לסניף מסוים
 * ומחזיר Map: barcode → { id, price }
 */
async function fetchExistingPrices(base44, branchId) {
  const existingMap = new Map();
  let skip = 0;

  while (true) {
    const rows = await withRetry(() =>
      base44.asServiceRole.entities.GroceryPrice.filter(
        { branch_id: branchId },
        'barcode',
        FETCH_BATCH,
        skip
      )
    );

    for (const row of rows) {
      existingMap.set(row.barcode, { id: row.id, price: row.price });
    }

    if (rows.length < FETCH_BATCH) break;
    skip += FETCH_BATCH;
    await sleep(300);
  }

  return existingMap;
}

async function decomposeBranch(base44, branch) {
  const branchId = String(branch.branch_id);
  const subChain = branch.sub_chain || 'שופרסל';
  const now = new Date().toISOString();

  let items;
  try {
    items = JSON.parse(branch.prices_data);
  } catch {
    console.error(`[${branchId}] שגיאה בפענוח JSON`);
    return { status: 'parse_error' };
  }

  if (!items || !items.length) {
    console.log(`[${branchId}] ריק`);
    return { status: 'empty' };
  }

  console.log(`[${branchId}] שולף רשומות קיימות...`);
  const existingMap = await fetchExistingPrices(base44, branchId);
  console.log(`[${branchId}] נמצאו ${existingMap.size} רשומות קיימות, בודק ${items.length} מוצרים`);

  const toCreate = [];
  const toUpdate = []; // [{ id, data }]
  let skipped = 0;

  for (const item of items) {
    const barcode = item.b;
    const price = item.p;
    if (!barcode || !price) continue;

    const existing = existingMap.get(barcode);

    if (!existing) {
      // מוצר חדש לגמרי
      toCreate.push({
        barcode,
        branch_id: branchId,
        chain_id: CHAIN_ID,
        sub_chain: subChain,
        product_name: item.n,
        price,
        unit_price: item.u,
        price_update_date: branch.prices_data_updated_at || now
      });
    } else if (existing.price !== price) {
      // מחיר השתנה — עדכן
      toUpdate.push({
        id: existing.id,
        data: {
          price,
          unit_price: item.u,
          product_name: item.n,
          price_update_date: branch.prices_data_updated_at || now
        }
      });
    } else {
      // מחיר זהה — דלג
      skipped++;
    }
  }

  console.log(`[${branchId}] create: ${toCreate.length}, update: ${toUpdate.length}, skip: ${skipped}`);

  // יצירות בבאצ'ים
  const CREATE_BATCH = 250;
  for (let i = 0; i < toCreate.length; i += CREATE_BATCH) {
    const batch = toCreate.slice(i, i + CREATE_BATCH);
    await withRetry(() =>
      base44.asServiceRole.entities.GroceryPrice.bulkCreate(batch)
    );
    console.log(`[${branchId}] ✓ created ${Math.min(i + CREATE_BATCH, toCreate.length)}/${toCreate.length}`);
    await sleep(SLEEP_MS);
  }

  // עדכונים אחד-אחד (אין bulkUpdate)
  for (let i = 0; i < toUpdate.length; i++) {
    const { id, data } = toUpdate[i];
    await withRetry(() =>
      base44.asServiceRole.entities.GroceryPrice.update(id, data)
    );
    if ((i + 1) % 100 === 0) {
      console.log(`[${branchId}] ✓ updated ${i + 1}/${toUpdate.length}`);
      await sleep(SLEEP_MS);
    }
  }

  // עדכן חותמת
  await withRetry(() =>
    base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
      prices_decomposed_at: now
    })
  );

  console.log(`[${branchId}] ✅ הושלם`);
  return { status: 'ok', items: items.length, created: toCreate.length, updated: toUpdate.length, skipped };
}

Deno.serve(async (req) => {
  const appId = Deno.env.get('BASE44_APP_ID');
  const serviceToken = (req.headers.get('base44-service-authorization') || '').replace('Bearer ', '').trim();
  const base44 = createClient({
    appId,
    apiUrl: 'https://app.base44.com',
    ...(serviceToken ? { serviceToken } : {}),
  });
  const startTime = Date.now();

  try {
    const allBranches = await withRetry(() =>
      base44.asServiceRole.entities.GroceryBranch.filter(
        { chain_id: CHAIN_ID, is_active: true },
        'prices_data_updated_at',
        1000
      )
    );

    const needsDecompose = allBranches.filter(b => {
      if (!b.prices_data || !b.prices_data_updated_at) return false;
      if (!b.prices_decomposed_at) return true;
      return new Date(b.prices_data_updated_at) > new Date(b.prices_decomposed_at);
    });

    if (!needsDecompose.length) {
      console.log('✅ אין סניפים לפירוק');
      return Response.json({ done: true, decomposed: 0, remaining: 0 });
    }

    console.log(`🔧 ${needsDecompose.length} סניפים ממתינים, מטפל ב-${BRANCHES_PER_RUN}`);

    const batch = needsDecompose.slice(0, BRANCHES_PER_RUN);
    const summary = { success: 0, failed: 0, total_items: 0, total_created: 0, total_updated: 0, total_skipped: 0, errors: [] };

    for (const branch of batch) {
      const result = await decomposeBranch(base44, branch);
      if (result.status === 'ok') {
        summary.success++;
        summary.total_items += result.items;
        summary.total_created += result.created;
        summary.total_updated += result.updated;
        summary.total_skipped += result.skipped;
      } else {
        summary.failed++;
        summary.errors.push({ branch_id: branch.branch_id, status: result.status });
      }
    }

    const elapsed = Math.round((Date.now() - startTime) / 1000);
    const remaining = needsDecompose.length - batch.length;
    console.log(`🏁 סיום: ${elapsed}s, נותרו ${remaining} סניפים`);
    return Response.json({ done: true, elapsed_s: elapsed, ...summary, remaining });

  } catch (error) {
    console.error('Fatal:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});