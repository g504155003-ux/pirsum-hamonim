/**
 * searchGroceryPrices - חיפוש מוצרים והשוואת מחירים בין סניפים
 * payload: { query, barcode, sub_chain, branch_ids, limit }
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const payload = await req.json().catch(() => ({}));
    const { query, barcode, sub_chain, branch_ids, limit = 50 } = payload;

    if (!query && !barcode) {
      return Response.json({ error: 'query or barcode is required' }, { status: 400 });
    }

    let results = [];

    if (barcode) {
      // חיפוש לפי ברקוד מדויק
      const filter = { barcode };
      if (sub_chain) filter.sub_chain = sub_chain;
      results = await base44.asServiceRole.entities.GroceryPrice.filter(filter, '-price_update_date', limit);
    } else {
      // חיפוש לפי שם מוצר (partial match דרך LLM אינדוקס)
      // כרגע חיפוש על כל הנתונים ופילטור בצד השרת
      const allPrices = await base44.asServiceRole.entities.GroceryPrice.filter(
        sub_chain ? { sub_chain } : {},
        '-price_update_date',
        500
      );

      const lowerQuery = query.toLowerCase();
      results = allPrices.filter(p =>
        p.product_name?.toLowerCase().includes(lowerQuery) ||
        p.barcode?.includes(query)
      ).slice(0, limit);
    }

    if (results.length === 0) {
      return Response.json({ results: [], message: 'לא נמצאו תוצאות' });
    }

    // קבלת פרטי הסניפים
    const branchIds = [...new Set(results.map(r => r.branch_id))];
    const branchMap = {};

    for (const bid of branchIds) {
      const branches = await base44.asServiceRole.entities.GroceryBranch.filter({
        branch_id: bid,
        chain_id: 'shufersal'
      });
      if (branches.length > 0) {
        branchMap[bid] = branches[0];
      }
    }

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
        is_on_sale: price.is_on_sale,
        sale_price: price.sale_price,
        sale_description: price.sale_description,
        sale_end_date: price.sale_end_date,
        price_update_date: price.price_update_date
      });
    }

    // מיון מחירים בכל מוצר מהזול ליקר
    const groupedList = Object.values(grouped).map(product => ({
      ...product,
      prices: product.prices.sort((a, b) => (a.is_on_sale ? a.sale_price || a.price : a.price) - (b.is_on_sale ? b.sale_price || b.price : b.price)),
      min_price: Math.min(...product.prices.map(p => p.is_on_sale && p.sale_price ? p.sale_price : p.price)),
      max_price: Math.max(...product.prices.map(p => p.price))
    }));

    return Response.json({ results: groupedList, total: groupedList.length });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});