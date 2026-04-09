/**
 * getBranchProducts - שליפת מוצרי סניף ספציפי עם מבצעים
 * payload: { branch_id, page, page_size, search }
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { branch_id, page = 0, page_size = 50, search = '' } = await req.json().catch(() => ({}));

    if (!branch_id) {
      return Response.json({ error: 'branch_id is required' }, { status: 400 });
    }

    const branchIdStr = String(branch_id);

    // שליפה ישירה עם limit גדול אחד
    const allPrices = await base44.asServiceRole.entities.GroceryPrice.filter(
      { branch_id: branchIdStr },
      'product_name',
      5000
    );

    // סינון לפי חיפוש
    const filtered = search
      ? allPrices.filter(p =>
          p.product_name?.toLowerCase().includes(search.toLowerCase()) ||
          p.barcode?.includes(search)
        )
      : allPrices;

    const total = filtered.length;

    // עימוד
    const paginated = filtered.slice(page * page_size, (page + 1) * page_size);

    // שלוף מבצעים רק עבור הדף הנוכחי — בבקשה אחת לפי branch_id
    const today = new Date().toISOString().split('T')[0];
    const paginatedBarcodes = new Set(paginated.map(p => p.barcode));

    let promoMap = {};
    if (paginated.length > 0) {
      const promos = await base44.asServiceRole.entities.GroceryPromo.filter(
        { branch_id: branchIdStr, is_active: true },
        'end_date',
        500
      ).catch(() => []);

      promos.forEach(promo => {
        if (promo.end_date && promo.end_date < today) return;
        if (!paginatedBarcodes.has(promo.barcode)) return;
        if (!promoMap[promo.barcode]) promoMap[promo.barcode] = [];
        promoMap[promo.barcode].push(promo);
      });
    }

    const products = paginated.map(p => ({
      barcode: p.barcode,
      product_name: p.product_name,
      price: p.price,
      unit_price: p.unit_price,
      price_update_date: p.price_update_date,
      promos: promoMap[p.barcode] || []
    }));

    return Response.json({ products, total, page, page_size, has_more: (page + 1) * page_size < total });

  } catch (error) {
    console.error('Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});