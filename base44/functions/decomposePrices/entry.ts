/**
 * decomposePrices — שלב 2: פירוק JSON לישויות GroceryPrice
 *
 * גישה חדשה (ללא מחיקה!):
 * - פשוט כותב את הרשומות החדשות
 * - מסמן prices_decomposed_at
 * - ניקוי ישנות נעשה בנפרד (cleanupOldPrices) כל שבוע
 *
 * למה ללא מחיקה? כי מחיקת 3000-5000 רשומות אחת-אחת = timeout תוך שניות.
 */
import { createClient } from 'npm:@base44/sdk@0.8.25';

const CHAIN_ID = 'shufersal';
const BRANCHES_PER_RUN = 1;
const CREATE_BATCH = 250;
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

  console.log(`[${branchId}] כותב ${items.length} פריטים (ללא מחיקה)`);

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

  // כתיבה בבאצ'ים
  for (let i = 0; i < records.length; i += CREATE_BATCH) {
    const batch = records.slice(i, i + CREATE_BATCH);
    await withRetry(() =>
      base44.asServiceRole.entities.GroceryPrice.bulkCreate(batch)
    );
    console.log(`[${branchId}] ✓ ${Math.min(i + CREATE_BATCH, records.length)}/${records.length}`);
    await sleep(SLEEP_MS);
  }

  // עדכן חותמת
  await withRetry(() =>
    base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
      prices_decomposed_at: now
    })
  );

  console.log(`[${branchId}] ✅ הושלם`);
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
    // טען רק סניפים שצריכים פירוק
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
    console.log(`🏁 סיום: ${elapsed}s, נותרו ${remaining} סניפים`);
    return Response.json({ done: true, elapsed_s: elapsed, ...summary, remaining });

  } catch (error) {
    console.error('Fatal:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});