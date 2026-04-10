/**
 * syncAllShufersalPrices
 * רץ על כל סניפי שופרסל בתורם ומסנכרן מחירים.
 * מיועד לאוטומציה מתוזמנת — מעבד BATCH_SIZE סניפים בכל ריצה
 * ושומר cursor ב-SystemSetting כדי להמשיך מאיפה שעצר.
 *
 * payload: { limit?: number, force_full?: boolean, reset_cursor?: boolean }
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const PRICE_BATCH = 20;
const UPDATE_BATCH = 5;
const SLEEP_BETWEEN_BATCHES = 2000;
const SLEEP_BETWEEN_BRANCHES = 500;
const BATCH_SIZE = 1; // סניפים לעיבוד בכל ריצה — נמוך כדי לא לחצות timeout ולא לפגוע ב-rate limit
const CURSOR_KEY = 'shufersal_sync_cursor'; // נשמר ב-SystemSetting

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function withRetry(fn, retries = 3, base = 3000) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || String(err).includes('429');
      if (isRL && i < retries - 1) {
        const wait = base * Math.pow(2, i);
        console.log(`  ⏳ Rate limited, waiting ${wait / 1000}s (retry ${i + 1}/${retries - 1})`);
        await sleep(wait);
      } else throw err;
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
    await sleep(SLEEP_BETWEEN_BATCHES);
  }

  for (let i = 0; i < toUpdate.length; i += UPDATE_BATCH) {
    const batch = toUpdate.slice(i, i + UPDATE_BATCH);
    for (const { id, data } of batch) {
      await withRetry(() => base44.asServiceRole.entities.GroceryPrice.update(id, data));
    }
    await sleep(SLEEP_BETWEEN_BATCHES);
  }

  const branchUpdate = { last_price_update: now, last_price_file: fileInfo.fileName, product_count: items.length };
  if (syncType === 'pricefull') { branchUpdate.last_full_sync = now; branchUpdate.last_full_sync_file = fileInfo.fileName; }
  await withRetry(() => base44.asServiceRole.entities.GroceryBranch.update(branch.id, branchUpdate));

  return { status: 'ok', file: fileInfo.fileName, created: toCreate.length, updated: toUpdate.length };
}

// --- Cursor helpers ---
async function getCursor(base44) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key: CURSOR_KEY });
  if (rows?.length > 0) return rows[0].value || null;
  return null;
}

async function setCursor(base44, value) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key: CURSOR_KEY });
  if (rows?.length > 0) {
    await base44.asServiceRole.entities.SystemSetting.update(rows[0].id, { value });
  } else {
    await base44.asServiceRole.entities.SystemSetting.create({ key: CURSOR_KEY, value });
  }
}

async function clearCursor(base44) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key: CURSOR_KEY });
  if (rows?.length > 0) {
    await base44.asServiceRole.entities.SystemSetting.update(rows[0].id, { value: null });
  }
}

// ---------------------

Deno.serve(async (req) => {
  // קוראים את ה-body ראשון, לפני שיוצרים בקשה חדשה
  const bodyText = await req.text().catch(() => '{}');
  let body = {};
  try { body = JSON.parse(bodyText || '{}'); } catch (_) {}

  // בונים headers חדשים לגמרי — מעבירים רק headers של auth/token
  // ומגדירים host קשיח כדי למנוע ENOTFOUND
  const APP_HOST = 'app--68bc9c6dd094981d49282e0d.base44.app';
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

  const fixedReq = new Request(`https://${APP_HOST}/`, {
    method: req.method,
    headers: cleanHeaders,
    body: bodyText || null,
  });
  const base44 = createClientFromRequest(fixedReq);

  try {
    const { force_full = false, reset_cursor = false, batch_size = body.batch_size ?? BATCH_SIZE } = body;

    if (reset_cursor) {
      await clearCursor(base44);
      console.log('Cursor reset.');
    }

    // שליפת כל הסניפים
    const allBranches = await withRetry(() =>
      base44.asServiceRole.entities.GroceryBranch.filter(
        { chain_id: CHAIN_ID, is_active: true }, 'branch_id', 1000
      )
    );

    // קריאת cursor (branch_id שממנו להמשיך)
    const cursor = reset_cursor ? null : await getCursor(base44);

    // מצא את נקודת ההתחלה
    let startIdx = 0;
    if (cursor) {
      const idx = allBranches.findIndex(b => b.branch_id === cursor);
      startIdx = idx >= 0 ? idx : 0;
    }

    const toProcess = allBranches.slice(startIdx, startIdx + batch_size);
    const isLastBatch = startIdx + batch_size >= allBranches.length;

    console.log(`Batch: branches ${startIdx + 1}–${startIdx + toProcess.length} of ${allBranches.length} (cursor=${cursor || 'start'})`);

    const summary = { success: 0, skipped: 0, no_file: 0, failed: 0, errors: [], batch_start: startIdx + 1, batch_end: startIdx + toProcess.length, total_branches: allBranches.length };

    for (let i = 0; i < toProcess.length; i++) {
      const branch = toProcess[i];
      console.log(`[${startIdx + i + 1}/${allBranches.length}] Branch ${branch.branch_id} - ${branch.name}`);
      try {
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

    // עדכן cursor: אם זה הבאץ' האחרון — אפס. אחרת — שמור את הסניף הבא
    if (isLastBatch || toProcess.length === 0) {
      await clearCursor(base44);
      summary.cycle_complete = true;
      console.log('Full cycle complete — cursor reset.');
    } else {
      const nextBranch = allBranches[startIdx + batch_size];
      await setCursor(base44, nextBranch.branch_id);
      summary.next_cursor = nextBranch.branch_id;
      console.log(`Next batch starts from branch_id=${nextBranch.branch_id}`);
    }

    console.log(`Done: ${JSON.stringify(summary)}`);
    return Response.json({ success: true, ...summary });

  } catch (error) {
    console.error('Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});