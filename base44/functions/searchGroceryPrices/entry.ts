/**
 * searchGroceryPrices - חיפוש מוצרים והשוואת מחירים בין סניפים
 * payload: { query, barcode, sub_chain }
 *
 * אסטרטגיית חיפוש:
 * 1. מחפשים ב-GroceryProduct (רשימת מוצרים ייחודית) עד שנגמרים הנתונים
 * 2. שולפים מחירים לכל הברקודים שנמצאו
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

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
      // שלב 1: סריקת GroceryProduct עמוד-עמוד עד שנגמרים התוצאות
      const lowerQuery = query.toLowerCase();
      const queryTerms = lowerQuery.split(/\s+/).filter(Boolean);
      const PAGE_SIZE = 5000;
      const PARALLEL = 2; // כמה עמודים במקביל (מוגבל למניעת rate limit)
      let page = 0;
      let matchingBarcodes = [];
      let keepFetching = true;

      while (keepFetching) {
        const batch = await Promise.all(
          Array.from({ length: PARALLEL }, (_, i) =>
            base44.asServiceRole.entities.GroceryProduct
              .filter({}, 'name', PAGE_SIZE, (page + i) * PAGE_SIZE)
              .catch(() => [])
          )
        );

        for (const pageResults of batch) {
          const found = pageResults
            .filter(p => {
              const name = (p.name || '').toLowerCase();
              return queryTerms.every(term => name.includes(term));
            })
            .map(p => p.barcode);
          matchingBarcodes.push(...found);
        }

        // אם כל העמודים האחרון חזר עם פחות מ-PAGE_SIZE רשומות — הגענו לסוף
        const lastPage = batch[PARALLEL - 1];
        if (!lastPage || lastPage.length < PAGE_SIZE) {
          keepFetching = false;
        }

        page += PARALLEL;

        // הגבלת בטיחות: עד 500,000 רשומות (100 עמודים × 5000)
        if (page >= 100) keepFetching = false;
      }

      if (matchingBarcodes.length === 0) {
        return Response.json({ results: [], message: 'לא נמצאו תוצאות' });
      }

      // שלב 2: שלוף מחירים לברקודים שנמצאו (עד 60 ייחודיים, ב-batches)
      const uniqueBarcodes = [...new Set(matchingBarcodes)].slice(0, 60);
      const PRICE_BATCH = 10;
      const allPriceResults = [];
      for (let i = 0; i < uniqueBarcodes.slice(0, 60).length; i += PRICE_BATCH) {
        const batchBarcodes = uniqueBarcodes.slice(i, i + PRICE_BATCH);
        const batchResults = await Promise.all(batchBarcodes.map(bc => {
          const filter = { barcode: bc };
          if (sub_chain) filter.sub_chain = sub_chain;
          return base44.asServiceRole.entities.GroceryPrice.filter(filter, 'price', 500).catch(() => []);
        }));
        allPriceResults.push(...batchResults.flat());
      }
      results = allPriceResults;
    }

    if (results.length === 0) {
      return Response.json({ results: [], message: 'לא נמצאו תוצאות' });
    }

    // שלוף פרטי סניפים
    const branchIds = [...new Set(results.map(r => r.branch_id))];
    const branchBatches = await Promise.all(
      branchIds.map(bid =>
        base44.asServiceRole.entities.GroceryBranch
          .filter({ branch_id: bid, chain_id: 'shufersal' }, 'name', 1)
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

    // שלוף מבצעים פעילים
    const barcodes = Object.keys(grouped);
    const today = new Date().toISOString().split('T')[0];
    const PROMO_BATCH = 20;
    const promoMap = {};

    for (let i = 0; i < barcodes.length; i += PROMO_BATCH) {
      const batch = barcodes.slice(i, i + PROMO_BATCH);
      const batchResults = await Promise.all(
        batch.map(bc =>
          base44.asServiceRole.entities.GroceryPromo
            .filter({ barcode: bc, is_active: true }, 'end_date', 100)
            .catch(() => [])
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