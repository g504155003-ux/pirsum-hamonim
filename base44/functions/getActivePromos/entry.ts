/**
 * getActivePromos - מחזיר מוצרים במבצע פעיל + מחיר רגיל להשוואה
 * payload: { sub_chain, limit, skip }
 */
import { createClientFromRequest } from 'npm:@base44/sdk@latest';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const payload = await req.json().catch(() => ({}));
    const { sub_chain, limit = 200, skip = 0 } = payload;

    const today = new Date().toISOString().split('T')[0];

    // שלוף כל המבצעים הפעילים
    const promos = await base44.asServiceRole.entities.GroceryPromo.filter(
      { is_active: true }, '-start_date', limit, skip
    );

    // סנן לפי תאריך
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

    // סנן לפי תת-רשת אם נבחרה
    const filteredPromos = activePromos.filter(p => {
      if (!sub_chain || sub_chain === 'all') return true;
      return branchMap[p.branch_id]?.sub_chain === sub_chain;
    });

    // שלוף מחירים רגילים לברקודים
    const barcodes = [...new Set(filteredPromos.map(p => p.barcode))];
    const priceMap = {}; // barcode+branch_id -> regular price

    for (let i = 0; i < barcodes.length; i += 10) {
      const batch = barcodes.slice(i, i + 10);
      await Promise.all(batch.map(async (bc) => {
        const prices = await base44.asServiceRole.entities.GroceryPrice.filter(
          { barcode: bc }, 'price', 100
        ).catch(() => []);
        prices.forEach(p => {
          priceMap[`${bc}_${p.branch_id}`] = p;
        });
      }));
    }

    // קיבוץ לפי ברקוד
    const grouped = {};
    for (const promo of filteredPromos) {
      const branch = branchMap[promo.branch_id];
      const key = promo.barcode;
      if (!grouped[key]) {
        grouped[key] = {
          barcode: promo.barcode,
          product_name: promo.product_name || '',
          promos: []
        };
      }

      const regularPriceEntry = priceMap[`${promo.barcode}_${promo.branch_id}`];
      const regularPrice = regularPriceEntry?.price || null;
      const unitPrice = regularPriceEntry?.unit_price || null; // מחיר ל-100 גר'

      // חשב חיסכון
      const promoPrice = promo.promo_price > 0 ? promo.promo_price : null;
      const savings = (regularPrice && promoPrice) ? (regularPrice - promoPrice) : null;
      const savingsPct = (savings && regularPrice) ? Math.round((savings / regularPrice) * 100) : null;

      // חיסכון לגרם: (regular_unit_price - promo_unit_price) 
      // נחשב promo_unit_price מהיחס: promo_price / regular_price * unit_price
      let savingsPerUnit = null;
      if (unitPrice && regularPrice && promoPrice) {
        const promoUnitPrice = (promoPrice / regularPrice) * unitPrice;
        savingsPerUnit = unitPrice - promoUnitPrice;
      }

      grouped[key].promos.push({
        ...promo,
        branch_name: branch?.name || promo.branch_id,
        city: branch?.city || '',
        sub_chain_name: branch?.sub_chain || promo.sub_chain || '',
        regular_price: regularPrice,
        unit_price: unitPrice,
        savings,
        savings_pct: savingsPct,
        savings_per_unit: savingsPerUnit
      });
    }

    const result = Object.values(grouped);

    // מיין לפי גודל החיסכון הממוצע
    result.sort((a, b) => {
      const avgSavA = a.promos.reduce((s, p) => s + (p.savings || 0), 0) / a.promos.length;
      const avgSavB = b.promos.reduce((s, p) => s + (p.savings || 0), 0) / b.promos.length;
      return avgSavB - avgSavA;
    });

    return Response.json({ promos: result, total: result.length });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});