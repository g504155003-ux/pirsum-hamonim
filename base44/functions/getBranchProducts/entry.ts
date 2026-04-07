/**
 * getBranchProducts - שליפת כל מוצרי סניף ספציפי עם מבצעים
 * payload: { branch_id, page, page_size, search }
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { branch_id, page = 0, page_size = 100, search = '' } = await req.json().catch(() => ({}));

    if (!branch_id) {
      return Response.json({ error: 'branch_id is required' }, { status: 400 });
    }

    // שליפת מוצרים של הסניף
    const allPrices = await base44.asServiceRole.entities.GroceryPrice.filter(
      { branch_id: String(branch_id) },
      'product_name',
      10000
    );

    // סינון לפי חיפוש פנימי
    const filtered = search
      ? allPrices.filter(p =>
          p.product_name?.toLowerCase().includes(search.toLowerCase()) ||
          p.barcode?.includes(search)
        )
      : allPrices;

    const total = filtered.length;

    // עימוד
    const paginated = filtered.slice(page * page_size, (page + 1) * page_size);
    const barcodes = paginated.map(p => p.barcode);

    // מבצעים לברקודים אלו
    const today = new Date().toISOString().split('T')[0];
    const promoMap = {};

    if (barcodes.length > 0) {
      const promoBatches = [];
      for (let i = 0; i < barcodes.length; i += 50) {
        promoBatches.push(barcodes.slice(i, i + 50));
      }
      for (const batch of promoBatches) {
        const results = await Promise.all(
          batch.map(bc =>
            base44.asServiceRole.entities.GroceryPromo.filter(
              { barcode: bc, branch_id: String(branch_id), is_active: true },
              'end_date',
              10
            ).catch(() => [])
          )
        );
        results.flat().forEach(promo => {
          if (promo.end_date && promo.end_date < today) return;
          if (!promoMap[promo.barcode]) promoMap[promo.barcode] = [];
          promoMap[promo.barcode].push(promo);
        });
      }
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
    return Response.json({ error: error.message }, { status: 500 });
  }
});