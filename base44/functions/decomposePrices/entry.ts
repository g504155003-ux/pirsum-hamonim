/**
 * decomposePrices — שלב 2: פירוק JSON לישויות GroceryPrice
 *
 * - רץ כל 5 דקות על ידי אוטומציה
 * - מטפל ב-BRANCHES_PER_RUN סניפים בכל ריצה (לא לחרוג מ-3 דקות)
 * - מזהה סניפים שצריך לפרק לפי prices_data_updated_at > prices_decomposed_at
 */
import { createClient } from 'npm:@base44/sdk@0.8.23';

const CHAIN_ID = 'shufersal';
const BRANCHES_PER_RUN = 5;    // כמה סניפים לטפל בכל ריצה
const DELETE_BATCH = 100;       // כמה מחיקות במקביל
const CREATE_BATCH = 500;       // כמה יצירות בבאצ'

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function withRetry(fn, retries = 4, baseDelay = 1500) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || String(err).includes('429');
      if (isRL && i < retries - 1) await sleep(baseDelay * Math.pow(2, i));
      else throw err;
    }
  }
}

async function decomposeBranch(base44, branch) {
  const branchId = String(branch.branch_id);
  const subChain = branch.sub_chain || 'שופרסל';
  const now = new Date().toISOString();

  // פרק את ה-JSON
  let items;
  try {
    items = JSON.parse(branch.prices_data);
  } catch {
    console.error(`[${branchId}] שגיאה בפענוח JSON`);
    return { status: 'parse_error' };
  }

  if (!items || !items.length) return { status: 'empty' };

  // מחק רשומות קיימות
  const existing = await withRetry(() =>
    base44.asServiceRole.entities.GroceryPrice.filter(
      { branch_id: branchId, chain_id: CHAIN_ID }, 'id', 10000
    )
  );

  if (existing.length > 0) {
    const ids = existing.map(r => r.id);
    for (let i = 0; i < ids.length; i += DELETE_BATCH) {
      await Promise.all(ids.slice(i, i + DELETE_BATCH).map(id =>
        withRetry(() => base44.asServiceRole.entities.GroceryPrice.delete(id))
      ));
    }
  }

  // צור רשומות חדשות מה-JSON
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
  }

  // עדכן חותמת זמן פירוק
  await withRetry(() =>
    base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
      prices_decomposed_at: now
    })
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
    // מצא סניפים שצריך לפרק: prices_data_updated_at קיים ו-prices_decomposed_at ישן ממנו
    const allBranches = await withRetry(() =>
      base44.asServiceRole.entities.GroceryBranch.filter(
        { chain_id: CHAIN_ID, is_active: true },
        'prices_data_updated_at',
        1000
      )
    );

    // סנן רק סניפים שצריך פירוק
    const needsDecompose = allBranches.filter(b => {
      if (!b.prices_data || !b.prices_data_updated_at) return false;
      if (!b.prices_decomposed_at) return true;
      return new Date(b.prices_data_updated_at) > new Date(b.prices_decomposed_at);
    });

    if (!needsDecompose.length) {
      console.log('✅ אין סניפים לפירוק');
      return Response.json({ done: true, decomposed: 0, remaining: 0 });
    }

    console.log(`🔧 decomposePrices — ${needsDecompose.length} סניפים ממתינים, מטפל ב-${BRANCHES_PER_RUN} עכשיו`);

    // טפל ב-BRANCHES_PER_RUN הראשונים
    const batch = needsDecompose.slice(0, BRANCHES_PER_RUN);
    const summary = { success: 0, failed: 0, total_items: 0, errors: [] };

    for (const branch of batch) {
      const result = await decomposeBranch(base44, branch);
      if (result.status === 'ok') {
        summary.success++;
        summary.total_items += result.items;
        console.log(`✓ [${branch.branch_id}] ${result.items} פריטים`);
      } else {
        summary.failed++;
        summary.errors.push({ branch_id: branch.branch_id, status: result.status });
        console.error(`✗ [${branch.branch_id}] ${result.status}`);
      }
    }

    const elapsed = Math.round((Date.now() - startTime) / 1000);
    const remaining = needsDecompose.length - batch.length;
    const result = { done: true, elapsed_s: elapsed, decomposed: summary.success, failed: summary.failed, total_items: summary.total_items, remaining, errors: summary.errors };
    console.log(`🎉 ${JSON.stringify(result)}`);
    return Response.json(result);

  } catch (error) {
    console.error('Fatal error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});