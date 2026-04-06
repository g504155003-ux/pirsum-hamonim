/**
 * syncAllShufersalPrices
 * רץ על כל סניפי שופרסל בתורם ומסנכרן מחירים.
 * מיועד לאוטומציה מתוזמנת.
 * payload: { sync_type?: 'price'|'pricefull', limit?: number, start_from?: string }
 *   start_from — branch_id להתחיל ממנו (לצורך המשך ריצה חלקית)
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const PRICE_BATCH = 500;
const SLEEP_BETWEEN_BATCHES = 1500;
const SLEEP_BETWEEN_BRANCHES = 2000;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function withRetry(fn, retries = 4, base = 3000) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || String(err).includes('429');
      if (isRL && i < retries - 1) { await sleep(base * Math.pow(2, i)); }
      else throw err;
    }
  }
}

async function fetchLatestFilesForBranch(branchId) {
  const url = `${SHUFERSAL_BASE}FileObject/UpdateCategory?catID=2&storeId=${branchId}&sort=Time&sortdir=DESC`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const out = { price: null, pricefull: null };
  const re = /href="(https?:\/\/[^"]+\.gz[^"]*)"/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const u = m[1].replace(/&amp;/g, '&');
    const fn = (u.match(/\/([^/?]+\.gz)/i) || [])[1];
    if (!fn) continue;
    const fl = fn.toLowerCase();
    if (fl.includes('pricefull') && !out.pricefull) out.pricefull = { url: u, fileName: fn };
    else if (fl.startsWith('price') && !fl.includes('pricefull') && !out.price) out.price = { url: u, fileName: fn };
    if (out.price && out.pricefull) break;
  }
  return out;
}

async function downloadAndDecompress(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  const buf = await res.arrayBuffer();
  const ds = new DecompressionStream('gzip');
  const w = ds.writable.getWriter(); const r = ds.readable.getReader();
  w.write(new Uint8Array(buf)); w.close();
  const chunks = [];
  while (true) { const { done, value } = await r.read(); if (done) break; chunks.push(value); }
  const out = new Uint8Array(chunks.reduce((s, c) => s + c.length, 0));
  let off = 0; for (const c of chunks) { out.set(c, off); off += c.length; }
  return new TextDecoder('utf-8').decode(out);
}

function parsePriceXml(xml) {
  const items = [];
  const re = /<Item>([\s\S]*?)<\/Item>/gi;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const b = m[1];
    const get = (t) => { const x = b.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)<\\/${t}>`, 'i')); return x ? x[1].trim() : null; };
    const barcode = get('ItemCode') || get('Barcode');
    const price = parseFloat(get('ItemPrice') || '0');
    if (!barcode || !price) continue;
    items.push({ barcode, price, name: get('ItemName'), unit_price: parseFloat(get('UnitOfMeasurePrice') || '0') || null });
  }
  return items;
}

async function syncBranch(base44, branch, syncType) {
  const branchId = branch.branch_id;

  const files = await fetchLatestFilesForBranch(branchId);
  const fileInfo = files[syncType] || files.pricefull || files.price;
  if (!fileInfo) return { status: 'no_file' };

  const lastFile = syncType === 'pricefull' ? branch.last_full_sync_file : branch.last_price_file;
  if (lastFile && lastFile === fileInfo.fileName) return { status: 'skipped', file: fileInfo.fileName };

  const xml = await downloadAndDecompress(fileInfo.url);
  const items = parsePriceXml(xml);
  if (!items.length) return { status: 'empty' };

  // שליפת מחירים קיימים לסניף
  const existing = await withRetry(() =>
    base44.asServiceRole.entities.GroceryPrice.filter(
      { branch_id: String(branchId), chain_id: CHAIN_ID }, null, 10000
    )
  );
  const existingMap = {};
  for (const p of existing) existingMap[p.barcode] = { id: p.id, price: p.price };

  const now = new Date().toISOString();
  const toCreate = [], toUpdate = [];

  for (const item of items) {
    const ex = existingMap[item.barcode];
    const rec = {
      barcode: item.barcode, branch_id: String(branchId),
      chain_id: CHAIN_ID, sub_chain: branch.sub_chain || 'שופרסל',
      product_name: item.name, price: item.price,
      unit_price: item.unit_price, price_update_date: now,
    };
    if (!ex) toCreate.push(rec);
    else if (ex.price !== item.price) toUpdate.push({ id: ex.id, data: rec });
  }

  for (let i = 0; i < toCreate.length; i += PRICE_BATCH) {
    await withRetry(() => base44.asServiceRole.entities.GroceryPrice.bulkCreate(toCreate.slice(i, i + PRICE_BATCH)));
    if (i + PRICE_BATCH < toCreate.length) await sleep(SLEEP_BETWEEN_BATCHES);
  }

  for (let i = 0; i < toUpdate.length; i += PRICE_BATCH) {
    await withRetry(() => Promise.all(
      toUpdate.slice(i, i + PRICE_BATCH).map(({ id, data }) =>
        base44.asServiceRole.entities.GroceryPrice.update(id, data)
      )
    ));
    if (i + PRICE_BATCH < toUpdate.length) await sleep(SLEEP_BETWEEN_BATCHES);
  }

  const branchUpdate = { last_price_update: now, last_price_file: fileInfo.fileName };
  if (syncType === 'pricefull') { branchUpdate.last_full_sync = now; branchUpdate.last_full_sync_file = fileInfo.fileName; }
  await withRetry(() => base44.asServiceRole.entities.GroceryBranch.update(branch.id, branchUpdate));

  return { status: 'ok', file: fileInfo.fileName, created: toCreate.length, updated: toUpdate.length };
}

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);

  try {
    try {
      const user = await base44.auth.me();
      if (user && user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    } catch { /* אוטומציה */ }

    const { limit = 500, start_from = null, force_full = false } = await req.json().catch(() => ({}));

    const branches = await withRetry(() =>
      base44.asServiceRole.entities.GroceryBranch.filter(
        { chain_id: CHAIN_ID, is_active: true }, 'branch_id', limit
      )
    );

    // סינון start_from
    const startIdx = start_from ? branches.findIndex(b => b.branch_id === String(start_from)) : 0;
    const toProcess = startIdx > 0 ? branches.slice(startIdx) : branches;

    console.log(`Syncing ${toProcess.length} branches (auto mode: full for new, price for existing)`);

    const summary = { success: 0, skipped: 0, no_file: 0, failed: 0, errors: [] };

    for (let i = 0; i < toProcess.length; i++) {
      const branch = toProcess[i];
      console.log(`[${i + 1}/${toProcess.length}] Branch ${branch.branch_id} - ${branch.name}`);
      try {
        // אוטו-מוד: סניף חדש (אין last_full_sync) → pricefull, אחרת → price
        const syncType = (force_full || !branch.last_full_sync) ? 'pricefull' : 'price';
        console.log(`  mode=${syncType}`);
        const result = await syncBranch(base44, branch, syncType);
        if (result.status === 'ok') { summary.success++; console.log(`  ✓ created=${result.created}, updated=${result.updated}`); }
        else if (result.status === 'skipped') { summary.skipped++; console.log(`  → already synced`); }
        else { summary.no_file++; console.log(`  → ${result.status}`); }
      } catch (err) {
        summary.failed++;
        summary.errors.push({ branch_id: branch.branch_id, error: err.message });
        console.error(`  ✗ ${err.message}`);
      }
      if (i < toProcess.length - 1) await sleep(SLEEP_BETWEEN_BRANCHES);
    }

    console.log(`Done: ${JSON.stringify(summary)}`);
    return Response.json({ success: true, total: toProcess.length, ...summary });

  } catch (error) {
    console.error('Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});