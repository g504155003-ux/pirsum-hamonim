/**
 * recalcProductCounts
 * סופר את כמות הרשומות ב-GroceryPrice לכל סניף ומעדכן product_count ב-GroceryBranch
 * admin only
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const APP_HOST = 'app--68bc9c6dd094981d49282e0d.base44.app';
const SLEEP = (ms) => new Promise(r => setTimeout(r, ms));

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

  const fixedReq = new Request(`https://${APP_HOST}/`, {
    method: req.method,
    headers: cleanHeaders,
    body: bodyText || null,
  });
  const base44 = createClientFromRequest(fixedReq);

  try {
    const user = await base44.auth.me();
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    // שליפת כל הסניפים
    const branches = await base44.asServiceRole.entities.GroceryBranch.filter(
      { chain_id: 'shufersal', is_active: true }, 'branch_id', 1000
    );

    console.log(`Processing ${branches.length} branches...`);
    let updated = 0;

    for (const branch of branches) {
      // סופרים ב-GroceryPrice עבור הסניף הזה
      const prices = await base44.asServiceRole.entities.GroceryPrice.filter(
        { branch_id: String(branch.branch_id) }, null, 10000
      );
      const count = prices.length;

      if (count !== (branch.product_count || 0)) {
        await base44.asServiceRole.entities.GroceryBranch.update(branch.id, { product_count: count });
        updated++;
        console.log(`Branch ${branch.branch_id} (${branch.name}): ${count} products`);
      }

      await SLEEP(200);
    }

    return Response.json({ success: true, total_branches: branches.length, updated });
  } catch (error) {
    console.error(error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});