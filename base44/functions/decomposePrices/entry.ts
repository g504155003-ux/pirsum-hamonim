import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const APP_HOST = 'app--68bc9c6dd094981d49282e0d.base44.app';
const CHAIN = 'shufersal';
const BATCH = 50;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const retry = async (fn) => {
  for (let i = 0; i < 4; i++) {
    try { return await fn(); }
    catch (e) {
      if ((e?.message?.includes('429') || String(e).includes('Rate')) && i < 3) {
        await sleep(3000 * Math.pow(2, i));
      } else throw e;
    }
  }
};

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
  const fixedReq = new Request(`https://${APP_HOST}/`, { method: req.method, headers: cleanHeaders, body: bodyText || null });
  const base44 = createClientFromRequest(fixedReq);

  try {
    const all = await retry(() =>
      base44.asServiceRole.entities.GroceryBranch.filter(
        { chain_id: CHAIN, is_active: true }, 'prices_data_updated_at', 500
      )
    );

    const pending = all.filter(b => {
      if (!b.prices_data_updated_at) return false;
      if (!b.prices_decomposed_at) return true;
      return new Date(b.prices_data_updated_at) > new Date(b.prices_decomposed_at);
    });

    if (!pending.length) {
      console.log('no branches to decompose');
      return Response.json({ done: true, remaining: 0 });
    }

    console.log(`${pending.length} pending, processing 2`);
    let created = 0, updated = 0, failed = 0;

    for (const meta of pending.slice(0, 2)) {
      const bid = String(meta.branch_id);
      try {
        const [full] = await retry(() =>
          base44.asServiceRole.entities.GroceryBranch.filter({ branch_id: bid }, 'branch_id', 1)
        );
        if (!full?.prices_data) continue;

        const items = JSON.parse(full.prices_data);
        if (!Array.isArray(items)) continue;

        const existing = new Map();
        let skip = 0;
        while (true) {
          const rows = await retry(() =>
            base44.asServiceRole.entities.GroceryPrice.filter({ branch_id: bid }, 'barcode', 1000, skip)
          );
          for (const r of rows) existing.set(r.barcode, { id: r.id, price: r.price });
          if (rows.length < 1000) break;
          skip += 1000;
          await sleep(300);
        }

        const toCreate = [], toUpdate = [];
        const now = new Date().toISOString();

        for (const it of items) {
          if (!it.b || !it.p) continue;
          const ex = existing.get(it.b);
          if (!ex) {
            toCreate.push({ barcode: it.b, branch_id: bid, chain_id: CHAIN, sub_chain: full.sub_chain || 'שופרסל', product_name: it.n, price: it.p, unit_price: it.u || null, price_update_date: full.prices_data_updated_at || now });
          } else if (ex.price !== it.p) {
            toUpdate.push({ id: ex.id, data: { price: it.p, unit_price: it.u || null, product_name: it.n, price_update_date: full.prices_data_updated_at || now } });
          }
        }

        for (let i = 0; i < toCreate.length; i += BATCH) {
          await retry(() => base44.asServiceRole.entities.GroceryPrice.bulkCreate(toCreate.slice(i, i + BATCH)));
          await sleep(500);
        }
        for (const { id, data } of toUpdate) {
          await retry(() => base44.asServiceRole.entities.GroceryPrice.update(id, data));
        }

        await retry(() => base44.asServiceRole.entities.GroceryBranch.update(meta.id, { prices_decomposed_at: now }));
        created += toCreate.length;
        updated += toUpdate.length;
        console.log(`[${bid}] +${toCreate.length} ~${toUpdate.length}`);

      } catch (e) {
        console.error(`[${bid}] ${e.message}`);
        failed++;
      }
    }

    return Response.json({ done: true, created, updated, failed, remaining: Math.max(0, pending.length - 2) });

  } catch (e) {
    console.error(e.message);
    return Response.json({ error: e.message }, { status: 500 });
  }
});