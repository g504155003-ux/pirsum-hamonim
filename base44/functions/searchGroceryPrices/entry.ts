/**
 * searchGroceryPrices - חיפוש מוצרים והשוואת מחירים בין סניפים
 * payload: { query, barcode, sub_chain }
 */
import { createClient } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const appId = Deno.env.get('BASE44_APP_ID');
    const serviceToken = req.headers.get('base44-service-authorization');
    const base44 = createClient({ appId, serverUrl: 'https://api.base44.app', serviceToken });

    const payload = await req.json().catch(() => ({}));
    const { query, barcode, sub_chain } = payload;

    if (!query && !barcode) {
      return Response.json({ error: 'query or barcode is required' }, { status: 400 });
    }

    let results = [];

    if (barcode) {
      const filter = { barcode };
      if (sub_chain) filter.sub_chain = sub_chain;
      results = await base44.asServiceRole.entities.GroceryPrice.filter(filter, 'price', 5000);
    } else {
      const lowerQuery = query.toLowerCase();
      const queryTerms = lowerQuery.split(/\s+/).filter(Boolean);
      const PAGE_SIZE = 5000;
      const PARALLEL = 2;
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

        const lastPage = batch[PARALLEL - 1];
        if (!lastPage || lastPage.length < PAGE_SIZE) keepFetching = false;
        page += PARALLEL;
        if (page >= 100) keepFetching = false;
      }

      if (matchingBarcodes.length === 0) {
        return Response.json({ results: [], message: 'לא נמצאו תוצאות' });
      }

      const uniqueBarcodes = [...new Set(matchingBarcodes)].slice(0, 60);
      const PRICE_BATCH = 10;
      const allPriceResults = [];
      for (let i = 0; i < uniqueBarcodes.length; i += PRICE_BATCH) {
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

    const grouped = {};
    for (const price of results) {
      if (!grouped[price.barcode]) {
        grouped[price.barcode] = { barcode: price.barcode, product_name: price.product_name, prices: [] };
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

    const groupedList = Object.values(grouped).map(product => {
      const prices = product.prices
        .map(price => ({ ...price, promos: promoMap[`${product.barcode}_${price.branch_id}`] || [] }))
        .sort((a, b) => a.price - b.price);
      return { ...product, prices, min_price: prices[0]?.price ?? 0, max_price: prices[prices.length - 1]?.price ?? 0 };
    });

    return Response.json({ results: groupedList, total: groupedList.length });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});