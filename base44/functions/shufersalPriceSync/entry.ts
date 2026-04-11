/**
 * shufersalPriceSync — deadline-aware, fast batching, full-sync via delete+recreate
 */
import { createClient } from 'npm:@base44/sdk@0.8.23';

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const CREATE_BATCH = 200;   // was 20
const UPDATE_BATCH = 50;    // was 5
const DELETE_BATCH = 200;
const SLEEP_MS = 200;       // was 2000
const DEFAULT_BATCH_SIZE = 1;
const CURSOR_KEY = 'shufersal_sync_cursor';
const LOCK_KEY = 'shufersal_sync_lock';
const LOCK_TTL_MS = 4 * 60 * 1000;
const DEADLINE_MS = 150_000; // exit gracefully after 2.5 min (hard limit is 3 min)

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function buildClient(req) {
  const appId = Deno.env.get('BASE44_APP_ID');
  const serviceToken = (req.headers.get('base44-service-authorization') || '').replace('Bearer ', '').trim();
  return createClient({ appId, apiUrl: 'https://app.base44.com', ...(serviceToken ? { serviceToken } : {}) });
}

async function withRetry(fn, retries = 3, baseDelay = 2000) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || String(err).includes('429');
      if (isRL && i < retries - 1) { await sleep(baseDelay * Math.pow(2, i)); }
      else throw err;
    }
  }
}

// --- Lock ---
async function acquireLock(base44) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key: LOCK_KEY });
  if (rows?.length > 0) {
    const age = Date.now() - (rows[0].value ? new Date(rows[0].value).getTime() : 0);
    if (age < LOCK_TTL_MS) { console.log(`🔒 Lock active (${Math.round(age/1000)}s) — skip`); return false; }
    await base44.asServiceRole.entities.SystemSetting.update(rows[0].id, { value: new Date().toISOString() });
  } else {
    await base44.asServiceRole.entities.SystemSetting.create({ key: LOCK_KEY, value: new Date().toISOString() });
  }
  return true;
}
async function releaseLock(base44) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key: LOCK_KEY });
  if (rows?.length > 0) await base44.asServiceRole.entities.SystemSetting.update(rows[0].id, { value: null });
}

// --- Cursor ---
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

// --- Fetch file list ---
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

// --- Stream-parse XML items (never loads full file into memory) ---
async function streamParseItems(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);

  const ds = new DecompressionStream('gzip');
  res.body.pipeTo(ds.writable).catch(() => {});
  const reader = ds.readable.getReader();
  const decoder = new TextDecoder('utf-8');

  const items = [];
  let buffer = '';
  const getTag = (b, t) => { const x = b.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)<\\/${t}>`, 'i')); return x ? x[1].trim() : null; };

  const flush = (buf) => {
    let start;
    while ((start = buf.indexOf('<Item>')) !== -1) {
      const end = buf.indexOf('</Item>', start);
      if (end === -1) break;
      const block = buf.slice(start + 6, end);
      buf = buf.slice(end + 7);
      const barcode = getTag(block, 'ItemCode') || getTag(block, 'Barcode');
      const price = parseFloat(getTag(block, 'ItemPrice') || '0');
      if (barcode && price) items.push({ barcode, price, name: getTag(block, 'ItemName'), unit_price: parseFloat(getTag(block, 'UnitOfMeasurePrice') || '0') || null });
    }
    return buf;
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    buffer = flush(buffer);
    if (buffer.length > 200000 && buffer.indexOf('<Item>') === -1) buffer = '';
  }
  buffer += decoder.decode();
  flush(buffer);

  return items;
}

// --- Sync a single branch ---
// For full sync: delete all existing prices then bulk-create (much faster than compare)
// For incremental: compare and update only changed prices
async function syncBranch(base44, branch, syncType, deadline) {
  const branchId = branch.branch_id;
  const files = await fetchLatestFilesForBranch(branchId);
  const fileInfo = syncType === 'pricefull' ? (files.pricefull || files.price) : (files.price || files.pricefull);
  if (!fileInfo) return { status: 'no_file' };

  const lastFile = (fileInfo === files.pricefull) ? branch.last_full_sync_file : branch.last_price_file;
  if (lastFile && lastFile === fileInfo.fileName) return { status: 'skipped' };

  const items = await streamParseItems(fileInfo.url);
  if (!items.length) return { status: 'empty' };
  console.log(`  parsed ${items.length} items`);

  const now = new Date().toISOString();
  const isFull = fileInfo === files.pricefull;

  if (isFull) {
    // FAST PATH: delete all existing → bulk create all new
    // Fetch IDs only (lightweight)
    const existing = await withRetry(() =>
      base44.asServiceRole.entities.GroceryPrice.filter({ branch_id: String(branchId), chain_id: CHAIN_ID }, 'id', 10000)
    );
    console.log(`  deleting ${existing.length} existing prices`);
    for (let i = 0; i < existing.length; i += DELETE_BATCH) {
      if (Date.now() > deadline) throw new Error('DEADLINE: delete phase');
      await Promise.all(existing.slice(i, i + DELETE_BATCH).map(p =>
        withRetry(() => base44.asServiceRole.entities.GroceryPrice.delete(p.id))
      ));
      await sleep(SLEEP_MS);
    }

    console.log(`  creating ${items.length} prices`);
    const records = items.map(item => ({ barcode: item.barcode, branch_id: String(branchId), chain_id: CHAIN_ID, sub_chain: branch.sub_chain || 'שופרסל', product_name: item.name, price: item.price, unit_price: item.unit_price, price_update_date: now }));
    for (let i = 0; i < records.length; i += CREATE_BATCH) {
      if (Date.now() > deadline) throw new Error('DEADLINE: create phase');
      await withRetry(() => base44.asServiceRole.entities.GroceryPrice.bulkCreate(records.slice(i, i + CREATE_BATCH)));
      await sleep(SLEEP_MS);
    }
  } else {
    // INCREMENTAL: fetch existing, compare, update changed only
    const existing = await withRetry(() =>
      base44.asServiceRole.entities.GroceryPrice.filter({ branch_id: String(branchId), chain_id: CHAIN_ID }, null, 10000)
    );
    const existingMap = {};
    for (const p of existing) existingMap[p.barcode] = { id: p.id, price: p.price };

    const toCreate = [], toUpdate = [];
    for (const item of items) {
      const ex = existingMap[item.barcode];
      const rec = { barcode: item.barcode, branch_id: String(branchId), chain_id: CHAIN_ID, sub_chain: branch.sub_chain || 'שופרסל', product_name: item.name, price: item.price, unit_price: item.unit_price, price_update_date: now };
      if (!ex) toCreate.push(rec);
      else if (ex.price !== item.price) toUpdate.push({ id: ex.id, data: rec });
    }
    console.log(`  create=${toCreate.length} update=${toUpdate.length}`);

    for (let i = 0; i < toCreate.length; i += CREATE_BATCH) {
      if (Date.now() > deadline) throw new Error('DEADLINE: create phase');
      await withRetry(() => base44.asServiceRole.entities.GroceryPrice.bulkCreate(toCreate.slice(i, i + CREATE_BATCH)));
      await sleep(SLEEP_MS);
    }
    for (let i = 0; i < toUpdate.length; i += UPDATE_BATCH) {
      if (Date.now() > deadline) throw new Error('DEADLINE: update phase');
      await Promise.all(toUpdate.slice(i, i + UPDATE_BATCH).map(({ id, data }) =>
        withRetry(() => base44.asServiceRole.entities.GroceryPrice.update(id, data))
      ));
      await sleep(SLEEP_MS);
    }
  }

  const branchUpdate = { last_price_update: now, last_price_file: fileInfo.fileName, product_count: items.length };
  if (isFull) { branchUpdate.last_full_sync = now; branchUpdate.last_full_sync_file = fileInfo.fileName; }
  await withRetry(() => base44.asServiceRole.entities.GroceryBranch.update(branch.id, branchUpdate));

  return { status: 'ok', file: fileInfo.fileName, items: items.length };
}

// ===================== MAIN =====================
Deno.serve(async (req) => {
  const bodyText = await req.text().catch(() => '{}');
  let body = {};
  try { body = JSON.parse(bodyText || '{}'); } catch (_) {}

  const base44 = buildClient(req);
  const startTime = Date.now();
  const deadline = startTime + DEADLINE_MS;

  try {
    const { force_full = false, reset_cursor = false, batch_size = body.batch_size ?? DEFAULT_BATCH_SIZE } = body;

    if (reset_cursor) {
      await clearCursor(base44);
      await releaseLock(base44);
      console.log('Cursor + lock reset.');
      if (batch_size === 0) return Response.json({ success: true, message: 'Cursor reset' });
    }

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

      console.log(`Batch: ${startIdx + 1}–${startIdx + toProcess.length} of ${allBranches.length}`);

      const summary = {
        success: 0, skipped: 0, no_file: 0, failed: 0, deadline_exit: false,
        errors: [], batch_start: startIdx + 1, batch_end: startIdx + toProcess.length, total_branches: allBranches.length
      };

      let lastProcessedIdx = startIdx - 1;

      for (let i = 0; i < toProcess.length; i++) {
        // Deadline check before starting each branch
        if (Date.now() > deadline) {
          console.log(`⏰ Deadline approaching — exiting after ${i} branches`);
          summary.deadline_exit = true;
          break;
        }

        const branch = toProcess[i];
        console.log(`[${startIdx + i + 1}/${allBranches.length}] Branch ${branch.branch_id} - ${branch.name}`);
        try {
          const syncType = (force_full || !branch.last_full_sync) ? 'pricefull' : 'price';
          const result = await syncBranch(base44, branch, syncType, deadline);
          if (result.status === 'ok') { summary.success++; console.log(`  ✓ items=${result.items}`); }
          else if (result.status === 'skipped') { summary.skipped++; console.log(`  → skipped`); }
          else { summary.no_file++; console.log(`  → ${result.status}`); }
          lastProcessedIdx = startIdx + i;
        } catch (err) {
          if (err.message.startsWith('DEADLINE')) {
            // Save cursor to retry this branch next run
            console.log(`⏰ Deadline hit mid-branch — will retry branch ${branch.branch_id}`);
            summary.deadline_exit = true;
            await setCursor(base44, branch.branch_id);
            summary.next_cursor = branch.branch_id;
            console.log(`Done (deadline): ${JSON.stringify(summary)}`);
            return Response.json({ success: true, ...summary });
          }
          summary.failed++;
          summary.errors.push({ branch_id: branch.branch_id, error: err.message });
          console.error(`  ✗ ${err.message}`);
          lastProcessedIdx = startIdx + i; // still advance past failed branch
        }
      }

      // Update cursor
      const nextIdx = lastProcessedIdx + 1;
      if (summary.deadline_exit) {
        // cursor already set above in deadline path; if we broke out of loop at deadline check
        const nextBranch = allBranches[nextIdx];
        if (nextBranch) {
          await setCursor(base44, nextBranch.branch_id);
          summary.next_cursor = nextBranch.branch_id;
        }
      } else if (isLastBatch || toProcess.length === 0) {
        await clearCursor(base44);
        summary.cycle_complete = true;
        console.log('Full cycle complete — cursor reset.');
      } else {
        const nextBranch = allBranches[startIdx + batch_size];
        if (nextBranch) {
          await setCursor(base44, nextBranch.branch_id);
          summary.next_cursor = nextBranch.branch_id;
        }
      }

      console.log(`Done: ${JSON.stringify(summary)}`);
      return Response.json({ success: true, ...summary });

    } finally {
      await releaseLock(base44);
    }

  } catch (error) {
    console.error('Error:', error.message);
    try { await releaseLock(base44); } catch (_) {}
    return Response.json({ error: error.message }, { status: 500 });
  }
});