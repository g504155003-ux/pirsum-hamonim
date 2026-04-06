/**
 * getActivePromos - מחזיר את כלל המוצרים שבמבצע פעיל
 * payload: { sub_chain, limit, skip }
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const payload = await req.json().catch(() => ({}));
    const { sub_chain, limit = 200, skip = 0 } = payload;

    const today = new Date().toISOString().split('T')[0];

    // שלוף כל המבצעים הפעילים
    const filter = { is_active: true };
    const promos = await base44.asServiceRole.entities.GroceryPromo.filter(
      filter, '-start_date', limit, skip
    );

    // סנן לפי תאריך בצד שרת
    const activePromos = promos.filter(p =>
      (!p.end_date || p.end_date >= today) &&
      (!p.start_date || p.start_date <= today)
    );

    if (activePromos.length === 0) {
      return Response.json({ promos: [], total: 0 });
    }

    // קבלת פרטי סניפים ייחודיים
    const branchIds = [...new Set(activePromos.map(p => p.branch_id))];
    const branchMap = {};
    for (const bid of branchIds) {
      const branches = await base44.asServiceRole.entities.GroceryBranch.filter(
        { branch_id: bid, chain_id: 'shufersal' }
      );
      if (branches.length > 0) branchMap[bid] = branches[0];
    }

    // קיבוץ לפי ברקוד+שם מוצר
    const grouped = {};
    for (const promo of activePromos) {
      // סנן לפי תת-רשת אם נבחרה
      const branch = branchMap[promo.branch_id];
      if (sub_chain && sub_chain !== 'all' && branch?.sub_chain !== sub_chain) continue;

      const key = promo.barcode;
      if (!grouped[key]) {
        grouped[key] = {
          barcode: promo.barcode,
          product_name: promo.product_name || '',
          promos: []
        };
      }
      grouped[key].promos.push({
        ...promo,
        branch_name: branch?.name || promo.branch_id,
        city: branch?.city || '',
        sub_chain_name: branch?.sub_chain || promo.sub_chain || ''
      });
    }

    const result = Object.values(grouped);

    return Response.json({ promos: result, total: result.length });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});