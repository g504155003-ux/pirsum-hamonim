/**
 * decomposePrices — שלב 2: פירוק JSON לישויות GroceryPrice
 *
 * גישה: 
 * - מוחק רשומות ישנות ב-10 במקביל (לא יותר)
 * - יוצר חדשות בבאצ' של 200
 * - השהיה של 800ms בין כל פעולה
 */
import { createClient } from 'npm:@base44/sdk@0.8.25';

const CHAIN_ID = 'shufersal';
const BRANCHES_PER_RUN = 1;
const DELETE_PARALLEL = 10;   // מחיקות מקביליות
const CREATE_BATCH = 200;
const SLEEP_MS = 800;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function withRetry(fn, retries = 4, baseDelay = 2000) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || String(err).includes('429');
      if (isRL && i < retries - 1) {
        const delay = baseDelay * (i + 1);
        console.log(`⏳ Rate limit, מחכה ${Math.round(delay/1000)}s`);
        await sleep(delay);
      } else {
        throw err;
      }
    }
  }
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

  if (!items || !items.length) return { status: 'empty' };
  console.log(`[${branchId}] פירוק ${items.length} פריטים`);

  // שלב 1: מחק רשומות ישנות בדפים של 200, מחיקה מקבילית קטנה
  let deleted = 0;
  while (true) {
    const existing = await withRetry(() =>
      base44.asServiceRole.entities.GroceryPrice.filter(
        { branch_id: branchId, chain_id: CHAIN_ID }, 'id', 200
      )
    );
    if (!existing.length) break;

    const ids = existing.map(r => r.id);
    for (let i = 0; i < ids.length; i += DELETE_PARALLEL) {
      await withRetry(() =>
        Promise.all(ids.slice(i, i + DELETE_PARALLEL).map(id =>
          base44.asServiceRole.entities.GroceryPrice.delete(id).catch(() => {})
        ))
      );
      await sleep(SLEEP_MS);
    }
    deleted += ids.length;
    console.log(`[${branchId}] נמחקו ${deleted} עד כה`);
  }

  await sleep(SLEEP_MS);

  // שלב 2: צור רשומות חדשות
  const records = items.map(item => ({
    barcode: item.b,
    branch_id: branchId,
    chain_id: CHAIN_ID,
    sub_chain: subChain,
    product_name: item.n,
    price: item.p,
    unit_price: item.u,
    price_update_date: branch.prices_data_updated_at || now
  }));

  for (let i = 0; i < records.length; i += CREATE_BATCH) {
    await withRetry(() =>
      base44.asServiceRole.entities.GroceryPrice.bulkCreate(records.slice(i, i + CREATE_BATCH))
    );
    console.log(`[${branchId}] נוצרו ${Math.min(i + CREATE_BATCH, records.length)}/${records.length}`);
    await sleep(SLEEP_MS);
  }

  // שלב 3: עדכן חותמת
  await withRetry(() =>
    base44.asServiceRole.entities.GroceryBranch.update(branch.id, { prices_decomposed_at: now })
  );

  return { status: 'ok', items: items.length };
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
    await sleep(SLEEP_MS);

    const needsDecompose = allBranches.filter(b => {
      if (!b.prices_data || !b.prices_data_updated_at) return false;
      if (!b.prices_decomposed_at) return true;
      return new Date(b.prices_data_updated_at) > new Date(b.prices_decomposed_at);
    });

    if (!needsDecompose.length) {
      console.log('✅ אין סניפים לפירוק');
      return Response.json({ done: true, decomposed: 0, remaining: 0 });
    }

    console.log(`🔧 decomposePrices — ${needsDecompose.length} ממתינים, מטפל ב-${BRANCHES_PER_RUN}`);

    const batch = needsDecompose.slice(0, BRANCHES_PER_RUN);
    const summary = { success: 0, failed: 0, total_items: 0, errors: [] };

    for (const branch of batch) {
      const result = await decomposeBranch(base44, branch);
      if (result.status === 'ok') {
        summary.success++;
        summary.total_items += result.items;
      } else {
        summary.failed++;
        summary.errors.push({ branch_id: branch.branch_id, status: result.status });
      }
    }

    const elapsed = Math.round((Date.now() - startTime) / 1000);
    const remaining = needsDecompose.length - batch.length;
    return Response.json({ done: true, elapsed_s: elapsed, ...summary, remaining });

  } catch (error) {
    console.error('Fatal error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});