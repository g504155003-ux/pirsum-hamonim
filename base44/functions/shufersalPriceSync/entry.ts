/**
 * shufersalPriceSync — with lock + file size guard
 */
import { createClient } from 'npm:@base44/sdk@0.8.23';

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const PRICE_BATCH = 20;
const UPDATE_BATCH = 5;
const SLEEP_BETWEEN_BATCHES = 2000;
const SLEEP_BETWEEN_BRANCHES = 500;
const DEFAULT_BATCH_SIZE = 1;
const CURSOR_KEY = 'shufersal_sync_cursor';
const LOCK_KEY = 'shufersal_sync_lock';
const LOCK_TTL_MS = 4 * 60 * 1000; // 4 minutes
// Removed MAX_COMPRESSED_BYTES limit — we now stream-parse instead

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function buildClient(req) {
  const appId = Deno.env.get('BASE44_APP_ID');
  const serviceToken = (req.headers.get('base44-service-authorization') || '').replace('Bearer ', '').trim();
  console.log(`[shufersalPriceSync] appId=${appId} hasServiceToken=${!!serviceToken}`);
  return createClient({
    appId,
    apiUrl: 'https://app.base44.com',
    ...(serviceToken ? { serviceToken } : {}),
  });
}

async function withRetry(fn, retries = 3, base = 3000) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || String(err).includes('429');
      if (isRL && i < retries - 1) {
        const wait = base * Math.pow(2, i);
        console.log(`  ⏳ Rate limited, waiting ${wait / 1000}s (retry ${i + 1})`);
        await sleep(wait);
      } else throw err;
    }
  }
}

// --- Lock helpers ---
async function acquireLock(base44) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key: LOCK_KEY });
  if (rows?.length > 0) {
    const lockTime = rows[0].value ? new Date(rows[0].value).getTime() : 0;
    const age = Date.now() - lockTime;
    if (age < LOCK_TTL_MS) {
      console.log(`🔒 Lock active (age=${Math.round(age / 1000)}s) — skipping run`);
      return false; // locked
    }
    // stale lock — overwrite
    await base44.asServiceRole.entities.SystemSetting.update(rows[0].id, { value: new Date().toISOString() });
  } else {
    await base44.asServiceRole.entities.SystemSetting.create({ key: LOCK_KEY, value: new Date().toISOString() });
  }
  return true;
}

async function releaseLock(base44) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key: LOCK_KEY });
  if (rows?.length > 0) {
    await base44.asServiceRole.entities.SystemSetting.update(rows[0].id, { value: null });
  }
}
// --------------------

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

// Stream-parse XML items from a gzipped URL — never loads full file into memory
async function streamParseItems(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);

  const ds = new DecompressionStream('gzip');
  res.body.pipeTo(ds.writable).catch(() => {}); // pipe, ignore close errors
  const reader = ds.readable.getReader();
  const decoder = new TextDecoder('utf-8');

  const items = [];
  let buffer = '';
  const getTag = (block, t) => { const x = block.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)<\\/${t}>`, 'i')); return x ? x[1].trim() : null; };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // Extract complete <Item>...</Item> blocks from buffer
    let start;
    while ((start = buffer.indexOf('<Item>')) !== -1) {
      const end = buffer.indexOf('</Item>', start);
      if (end === -1) break; // incomplete — wait for more data
      const block = buffer.slice(start + 6, end);
      buffer = buffer.slice(end + 7);

      const barcode = getTag(block, 'ItemCode') || getTag(block, 'Barcode');
      const price = parseFloat(getTag(block, 'ItemPrice') || '0');
      if (!barcode || !price) continue;
      items.push({ barcode, price, name: getTag(block, 'ItemName'), unit_price: parseFloat(getTag(block, 'UnitOfMeasurePrice') || '0') || null });
    }

    // Keep buffer small — only retain the last partial item
    if (buffer.length > 200000 && buffer.indexOf('<Item>') === -1) buffer = '';
  }
  // Flush decoder
  buffer += decoder.decode();
  // Final pass on remaining buffer
  let start;
  while ((start = buffer.indexOf('<Item>')) !== -1) {
    const end = buffer.indexOf('</Item>', start);
    if (end === -1) break;
    const block = buffer.slice(start + 6, end);
    buffer = buffer.slice(end + 7);
    const getT = (b, t) => { const x = b.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)<\\/${t}>`, 'i')); return x ? x[1].trim() : null; };
    const barcode = getT(block, 'ItemCode') || getT(block, 'Barcode');
    const price = parseFloat(getT(block, 'ItemPrice') || '0');
    if (barcode && price) items.push({ barcode, price, name: getT(block, 'ItemName'), unit_price: parseFloat(getT(block, 'UnitOfMeasurePrice') || '0') || null });
  }

  return items;
}

// Kept for reference — no longer used (replaced by streamParseItems)
// function parsePriceXml(xml) { ... }

async function syncBranch(base44, branch, syncType) {
  const branchId = branch.branch_id;
  const files = await fetchLatestFilesForBranch(branchId);

  // For incremental sync, prefer Price file; fallback to PriceFull only if no Price file
  const fileInfo = syncType === 'pricefull'
    ? (files.pricefull || files.price)
    : (files.price || files.pricefull);

  if (!fileInfo) return { status: 'no_file' };

  const lastFile = (fileInfo === files.pricefull) ? branch.last_full_sync_file : branch.last_price_file;
  if (lastFile && lastFile === fileInfo.fileName) return { status: 'skipped' };

  const items = await streamParseItems(fileInfo.url);
  if (!items.length) return { status: 'empty' };

  const existing = await withRetry(() =>
    base44.asServiceRole.entities.GroceryPrice.filter({ branch_id: String(branchId), chain_id: CHAIN_ID }, null, 10000)
  );
  const existingMap = {};
  for (const p of existing) existingMap[p.barcode] = { id: p.id, price: p.price };

  const now = new Date().toISOString();
  const toCreate = [], toUpdate = [];
  for (const item of items) {
    const ex = existingMap[item.barcode];
    const rec = { barcode: item.barcode, branch_id: String(branchId), chain_id: CHAIN_ID, sub_chain: branch.sub_chain || 'שופרסל', product_name: item.name, price: item.price, unit_price: item.unit_price, price_update_date: now };
    if (!ex) toCreate.push(rec);
    else if (ex.price !== item.price) toUpdate.push({ id: ex.id, data: rec });
  }

  for (let i = 0; i < toCreate.length; i += PRICE_BATCH) {
    await withRetry(() => base44.asServiceRole.entities.GroceryPrice.bulkCreate(toCreate.slice(i, i + PRICE_BATCH)));
    await sleep(SLEEP_BETWEEN_BATCHES);
  }
  for (let i = 0; i < toUpdate.length; i += UPDATE_BATCH) {
    for (const { id, data } of toUpdate.slice(i, i + UPDATE_BATCH))
      await withRetry(() => base44.asServiceRole.entities.GroceryPrice.update(id, data));
    await sleep(SLEEP_BETWEEN_BATCHES);
  }

  const isFull = fileInfo === files.pricefull;
  const branchUpdate = { last_price_update: now, last_price_file: fileInfo.fileName, product_count: items.length };
  if (isFull) { branchUpdate.last_full_sync = now; branchUpdate.last_full_sync_file = fileInfo.fileName; }
  await withRetry(() => base44.asServiceRole.entities.GroceryBranch.update(branch.id, branchUpdate));

  return { status: 'ok', file: fileInfo.fileName, created: toCreate.length, updated: toUpdate.length };
}

// --- Cursor helpers ---
async function getCursor(base44) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key: CURSOR_KEY });
  return rows?.length > 0 ? (rows[0].value || null) : null;
}

async function setCursor(base44, value) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key: CURSOR_KEY });
  if (rows?.length > 0) await base44.asServiceRole.entities.SystemSetting.update(rows[0].id, { value });
  else await base44.asServiceRole.entities.SystemSetting.create({ key: CURSOR_KEY, value });
}

async function clearCursor(base44) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key: CURSOR_KEY });
  if (rows?.length > 0) await base44.asServiceRole.entities.SystemSetting.update(rows[0].id, { value: null });
}
// ---------------------

Deno.serve(async (req) => {
  const bodyText = await req.text().catch(() => '{}');
  let body = {};
  try { body = JSON.parse(bodyText || '{}'); } catch (_) {}

  const base44 = buildClient(req);

  try {
    const { force_full = false, reset_cursor = false, batch_size = body.batch_size ?? DEFAULT_BATCH_SIZE } = body;

    if (reset_cursor) {
      await clearCursor(base44);
      await releaseLock(base44);
      console.log('Cursor + lock reset.');
      if (batch_size === 0) return Response.json({ success: true, message: 'Cursor reset' });
    }

    // Acquire lock — skip if another instance is already running
    const locked = await acquireLock(base44);
    if (!locked) {
      return Response.json({ success: true, skipped_reason: 'locked', message: 'Another run is in progress' });
    }

    try {
      const allBranches = await withRetry(() =>
        base44.asServiceRole.entities.GroceryBranch.filter({ chain_id: CHAIN_ID, is_active: true }, 'branch_id', 1000)
      );

      const cursor = reset_cursor ? null : await getCursor(base44);
      let startIdx = 0;
      if (cursor) {
        const idx = allBranches.findIndex(b => b.branch_id === cursor);
        startIdx = idx >= 0 ? idx : 0;
      }

      const toProcess = allBranches.slice(startIdx, startIdx + batch_size);
      const isLastBatch = startIdx + batch_size >= allBranches.length;

      console.log(`Batch: ${startIdx + 1}–${startIdx + toProcess.length} of ${allBranches.length} (cursor=${cursor || 'start'})`);

      const summary = { success: 0, skipped: 0, no_file: 0, failed: 0, errors: [], batch_start: startIdx + 1, batch_end: startIdx + toProcess.length, total_branches: allBranches.length };

      for (let i = 0; i < toProcess.length; i++) {
        const branch = toProcess[i];
        console.log(`[${startIdx + i + 1}/${allBranches.length}] Branch ${branch.branch_id} - ${branch.name}`);
        try {
          const syncType = (force_full || !branch.last_full_sync) ? 'pricefull' : 'price';
          const result = await syncBranch(base44, branch, syncType);
          if (result.status === 'ok') { summary.success++; console.log(`  ✓ created=${result.created}, updated=${result.updated}`); }
          else if (result.status === 'skipped') { summary.skipped++; console.log(`  → skipped`); }

          else { summary.no_file++; console.log(`  → ${result.status}`); }
        } catch (err) {
          summary.failed++;
          summary.errors.push({ branch_id: branch.branch_id, error: err.message });
          console.error(`  ✗ ${err.message}`);
        }
        if (i < toProcess.length - 1) await sleep(SLEEP_BETWEEN_BRANCHES);
      }

      if (isLastBatch || toProcess.length === 0) {
        await clearCursor(base44);
        summary.cycle_complete = true;
        console.log('Full cycle complete — cursor reset.');
      } else {
        const nextBranch = allBranches[startIdx + batch_size];
        await setCursor(base44, nextBranch.branch_id);
        summary.next_cursor = nextBranch.branch_id;
      }

      console.log(`Done: ${JSON.stringify(summary)}`);
      return Response.json({ success: true, ...summary });

    } finally {
      // Always release lock when done
      await releaseLock(base44);
    }

  } catch (error) {
    console.error('Error:', error.message);
    // Try to release lock on unexpected error
    try { await releaseLock(base44); } catch (_) {}
    return Response.json({ error: error.message }, { status: 500 });
  }
});