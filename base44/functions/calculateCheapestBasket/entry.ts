/**
 * calculateCheapestBasket
 * payload: { barcodes: string[] }
 */
import { createClient } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const appId = Deno.env.get('BASE44_APP_ID');
    const serviceToken = req.headers.get('base44-service-authorization');
    const base44 = createClient({ appId, serverUrl: 'https://api.base44.app', serviceToken });

    const { barcodes } = await req.json().catch(() => ({}));

    if (!barcodes || barcodes.length === 0) {
      return Response.json({ error: 'barcodes is required' }, { status: 400 });
    }

    const priceResults = await Promise.all(
      barcodes.map(bc =>
        base44.asServiceRole.entities.GroceryPrice.filter({ barcode: bc }, 'price', 1000).catch(() => [])
      )
    );

    const branchMap = {};
    barcodes.forEach((bc, idx) => {
      priceResults[idx].forEach(row => {
        if (!branchMap[row.branch_id]) {
          branchMap[row.branch_id] = { branch_id: row.branch_id, sub_chain: row.sub_chain, items: {} };
        }
        if (!branchMap[row.branch_id].items[bc] || row.price < branchMap[row.branch_id].items[bc]) {
          branchMap[row.branch_id].items[bc] = row.price;
        }
      });
    });

    const completeBranches = Object.values(branchMap).filter(branch =>
      barcodes.every(bc => branch.items[bc] != null)
    );

    if (completeBranches.length === 0) {
      return Response.json({ results: [], message: 'לא נמצא סניף שמחזיק את כל המוצרים' });
    }

    const ranked = completeBranches
      .map(branch => ({
        branch_id: branch.branch_id,
        sub_chain: branch.sub_chain,
        total: barcodes.reduce((sum, bc) => sum + (branch.items[bc] || 0), 0),
        prices_per_item: branch.items
      }))
      .sort((a, b) => a.total - b.total);

    const topBranches = ranked.slice(0, 10);
    const branchDetails = await Promise.all(
      topBranches.map(b =>
        base44.asServiceRole.entities.GroceryBranch.filter({ branch_id: b.branch_id, chain_id: 'shufersal' }, 'name', 1).catch(() => [])
      )
    );

    const results = topBranches.map((b, i) => ({
      ...b,
      branch_name: branchDetails[i][0]?.name || b.branch_id,
      city: branchDetails[i][0]?.city || '',
      address: branchDetails[i][0]?.address || ''
    }));

    return Response.json({ results, total_branches_checked: Object.keys(branchMap).length });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});