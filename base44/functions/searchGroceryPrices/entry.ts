/**
 * searchGroceryPrices - חיפוש מוצרים והשוואת מחירים בין סניפים
 * payload: { query, barcode, sub_chain, limit }
 */
import { createClientFromRequest } from 'npm:@base44/sdk@latest';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const payload = await req.json().catch(() => ({}));
    const { query, barcode, sub_chain } = payload;

    if (!query && !barcode) {
      return Response.json({ error: 'query or barcode is required' }, { status: 400 });
    }

    let results = [];

    if (barcode) {
      // חיפוש לפי ברקוד מדויק
      const filter = { barcode };
      if (sub_chain) filter.sub_chain = sub_chain;
      results = await base44.asServiceRole.entities.GroceryPrice.filter(filter, 'price', 5000);
    } else {
      // חיפוש לפי שם — 3 דפים מקבילים
      const PAGE_SIZE = 5000;
      const MAX_PAGES = 3;
      const baseFilter = sub_chain ? { sub_chain } : {};
      const lowerQuery = query.toLowerCase();

      const pagePromises = Array.from({ length: MAX_PAGES }, (_, i) =>
        base44.asServiceRole.entities.GroceryPrice.filter(
          baseFilter, 'product_name', PAGE_SIZE, i * PAGE_SIZE
        ).catch(() => [])
      );

      const pages = await Promise.all(pagePromises);
      const allRecords = pages.flat();

      results = allRecords.filter(p =>
        p.product_name?.toLowerCase().includes(lowerQuery) ||
        p.barcode?.includes(query)
      );
    }

    if (results.length === 0) {
      return Response.json({ results: [], message: 'לא נמצאו תוצאות' });
    }

    // קבלת פרטי כל הסניפים במכה אחת
    const branchIds = [...new Set(results.map(r => r.branch_id))];
    const branchBatches = await Promise.all(
      branchIds.map(bid =>
        base44.asServiceRole.entities.GroceryBranch.filter({ branch_id: bid, chain_id: 'shufersal' }, 'name', 1)
          .catch(() => [])
      )
    );
    const branchMap = {};
    branchBatches.forEach(batch => {
      if (batch.length > 0) branchMap[batch[0].branch_id] = batch[0];
    });

    // קיבוץ לפי ברקוד
    const grouped = {};
    for (const price of results) {
      if (!grouped[price.barcode]) {
        grouped[price.barcode] = {
          barcode: price.barcode,
          product_name: price.product_name,
          prices: []
        };
      }
      grouped[price.barcode].prices.push({
        branch_id: price.branch_id,
        branch_name: branchMap[price.branch_id]?.name || price.branch_id,
        city: branchMap[price.branch_id]?.city || '',
        sub_chain: price.sub_chain,
        price: price.price,
        unit_price: price.unit_price,
        price_update_date: price.price_update_date
      });
    }

    // שליפת מבצעים פעילים לברקודים — במקביל
    const barcodes = Object.keys(grouped);
    const today = new Date().toISOString().split('T')[0];
    const PROMO_BATCH = 20;

    const promoBatches = [];
    for (let i = 0; i < barcodes.length; i += PROMO_BATCH) {
      const batch = barcodes.slice(i, i + PROMO_BATCH);
      promoBatches.push(batch);
    }

    const promoMap = {};
    for (const batch of promoBatches) {
      const batchResults = await Promise.all(
        batch.map(bc =>
          base44.asServiceRole.entities.GroceryPromo.filter(
            { barcode: bc, is_active: true }, 'end_date', 100
          ).catch(() => [])
        )
      );
      batchResults.flat().forEach(promo => {
        if (promo.end_date && promo.end_date < today) return;
        const key = `${promo.barcode}_${promo.branch_id}`;
        if (!promoMap[key]) promoMap[key] = [];
        promoMap[key].push(promo);
      });
    }

    // הוסף מבצעים + מיון
    const groupedList = Object.values(grouped).map(product => {
      const prices = product.prices
        .map(price => ({
          ...price,
          promos: promoMap[`${product.barcode}_${price.branch_id}`] || []
        }))
        .sort((a, b) => a.price - b.price);

      return {
        ...product,
        prices,
        min_price: prices[0]?.price ?? 0,
        max_price: prices[prices.length - 1]?.price ?? 0
      };
    });

    return Response.json({ results: groupedList, total: groupedList.length });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});