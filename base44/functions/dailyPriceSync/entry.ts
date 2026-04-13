/**
 * dailyPriceSync — מסנכרן קבצי price יומיים במהירות
 * מעבד מספר סניפים במקביל כדי לסיים את כל הסניפים תוך שעות בודדות
 *
 * אסטרטגיה:
 * - רק קבצי price (incremental) — לא pricefull
 * - PARALLEL_BRANCHES סניפים במקביל
 * - BATCH_SIZE סניפים בכל ריצה (כל 5 דקות)
 * - cursor נפרד מהסנכרון המלא
 */
import { createClient } from 'npm:@base44/sdk@0.8.23';

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const BATCH_SIZE = 30;          // סניפים לסריקת metadata בכל ריצה
const PARALLEL_CHECK = 3;      // כמה בדיקות metadata מקביל
const PARALLEL_DOWNLOAD = 1;  // כמה הורדות XML מקביל (כבד)
const CREATE_BATCH = 200;
const UPDATE_BATCH = 50;
const SLEEP_MS = 300;
const CURSOR_KEY = 'daily_price_sync_cursor';
const LOCK_KEY = 'daily_price_sync_lock';
const LOCK_TTL_MS = 4 * 60 * 1000;
const DEADLINE_MS = 145_000; // 2.4 דקות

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
      if (isRL && i < retries - 1) await sleep(baseDelay * Math.pow(2, i));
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

// --- שליפת קובץ price לסניף (metadata בלבד) ---

// --- שליפת קובץ price לסניף (metadata בלבד) ---
async function fetchPriceFileForBranch(branchId) {
  const url = `${SHUFERSAL_BASE}FileObject/UpdateCategory?catID=1&storeId=${branchId}&sort=Time&sortdir=DESC`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) return null;
  const html = await res.text();
  const re = /href="(https?:\/\/[^"]+\.gz[^"]*)"/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const u = m[1].replace(/&amp;/g, '&');
    const fn = (u.match(/\/([^/?]+\.gz)/i) || [])[1];
    if (!fn) continue;
    const fl = fn.toLowerCase();
    if (fl.startsWith('price') && !fl.includes('pricefull')) return { url: u, fileName: fn };
  }
  return null;
}

// --- Stream-parse XML ---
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
  flush(buffer + decoder.decode());
  return items;
}

// --- סנכרון סניף בודד (incremental) — מקבל fileInfo מוכן, לא שולף שוב ---
async function syncBranchIncremental(base44, branch, fileInfo) {
  const branchId = branch.branch_id;
  if (!fileInfo) return { status: 'no_file' };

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

  for (let i = 0; i < toCreate.length; i += CREATE_BATCH) {
    await withRetry(() => base44.asServiceRole.entities.GroceryPrice.bulkCreate(toCreate.slice(i, i + CREATE_BATCH)));
    await sleep(SLEEP_MS);
  }
  for (let i = 0; i < toUpdate.length; i += UPDATE_BATCH) {
    await Promise.all(toUpdate.slice(i, i + UPDATE_BATCH).map(({ id, data }) =>
      withRetry(() => base44.asServiceRole.entities.GroceryPrice.update(id, data))
    ));
    await sleep(SLEEP_MS);
  }

  await withRetry(() => base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
    last_price_update: now,
    last_price_file: fileInfo.fileName,
    price_file_count: items.length
  }));

  return { status: 'ok', file: fileInfo.fileName, created: toCreate.length, updated: toUpdate.length, items: items.length };
}

// ===================== MAIN =====================
Deno.serve(async (req) => {
  const bodyText = await req.text().catch(() => '{}');
  let body = {};
  try { body = JSON.parse(bodyText || '{}'); } catch (_) {}

  const base44 = buildClient(req);
  const startTime = Date.now();
  const deadline = startTime + DEADLINE_MS;

  let lockReleased = false;
  try {
    const { reset_cursor = false } = body;

    if (reset_cursor) {
      await clearCursor(base44);
      await releaseLock(base44);
      return Response.json({ success: true, message: 'Cursor reset' });
    }

    const locked = await acquireLock(base44);
    if (!locked) return Response.json({ success: true, skipped_reason: 'locked' });

    try {
      const allBranches = await withRetry(() =>
        base44.asServiceRole.entities.GroceryBranch.filter({ chain_id: CHAIN_ID, is_active: true }, 'branch_id', 1000)
      );

      const cursor = await getCursor(base44);
      let startIdx = 0;
      if (cursor) {
        const idx = allBranches.findIndex(b => b.branch_id === cursor);
        startIdx = idx >= 0 ? idx : 0;
      }

      const toProcess = allBranches.slice(startIdx, startIdx + BATCH_SIZE);
      const isLastBatch = startIdx + BATCH_SIZE >= allBranches.length;

      console.log(`📦 Daily Price Sync: סריקת ${toProcess.length} סניפים (${startIdx + 1}–${startIdx + toProcess.length} מתוך ${allBranches.length})`);

      const summary = { success: 0, skipped: 0, no_file: 0, failed: 0, errors: [] };
      let deadlineHit = false;

      // === שלב 1: סריקת metadata מהירה (PARALLEL_CHECK מקביל) ===
      const toDownload = []; // סניפים שבאמת שינו קובץ

      for (let i = 0; i < toProcess.length; i += PARALLEL_CHECK) {
        if (Date.now() > deadline) { deadlineHit = true; break; }
        const chunk = toProcess.slice(i, i + PARALLEL_CHECK);
        const metaResults = await Promise.allSettled(
          chunk.map(async (branch) => {
            const fileInfo = await fetchPriceFileForBranch(branch.branch_id);
            return { branch, fileInfo };
          })
        );
        for (const r of metaResults) {
          if (r.status !== 'fulfilled' || !r.value.fileInfo) { summary.no_file++; continue; }
          const { branch, fileInfo } = r.value;
          if (branch.last_price_file === fileInfo.fileName) { summary.skipped++; continue; }
          toDownload.push({ branch, fileInfo }); // צריך הורדה
        }
        await sleep(50);
      }

      console.log(`🔍 metadata סורק: ${toProcess.length} סניפים → ${toDownload.length} שינו קובץ, ${summary.skipped} ללא שינוי`);

      // === שלב 2: הורדה+parse+DB רק לאלה שהשתנו (PARALLEL_DOWNLOAD מקביל) ===
      for (let i = 0; i < toDownload.length; i += PARALLEL_DOWNLOAD) {
        if (Date.now() > deadline) { deadlineHit = true; break; }
        const chunk = toDownload.slice(i, i + PARALLEL_DOWNLOAD);
        const results = await Promise.allSettled(
          chunk.map(({ branch, fileInfo }) => syncBranchIncremental(base44, branch, fileInfo))
        );
        for (let j = 0; j < results.length; j++) {
          const r = results[j];
          const { branch } = chunk[j];
          if (r.status === 'fulfilled') {
            const res = r.value;
            if (res.status === 'ok') { summary.success++; console.log(`✓ [${branch.branch_id}] ${res.created}c ${res.updated}u`); }
            else { summary.no_file++; }
          } else {
            summary.failed++;
            summary.errors.push({ branch_id: branch.branch_id, error: r.reason?.message });
            console.error(`✗ [${branch.branch_id}] ${r.reason?.message}`);
          }
        }
        await sleep(SLEEP_MS);
      }

      // עדכון cursor
      if (deadlineHit) {
        const nextBranch = allBranches[startIdx + BATCH_SIZE];
        if (nextBranch) await setCursor(base44, nextBranch.branch_id);
        summary.deadline_exit = true;
      } else if (isLastBatch || toProcess.length === 0) {
        await clearCursor(base44);
        summary.cycle_complete = true;
        console.log(`🎉 מחזור יומי הושלם! ${allBranches.length} סניפים`);
      } else {
        const nextBranch = allBranches[startIdx + BATCH_SIZE];
        if (nextBranch) {
          await setCursor(base44, nextBranch.branch_id);
          summary.next_cursor = nextBranch.branch_id;
        }
      }

      const elapsed = Math.round((Date.now() - startTime) / 1000);
      console.log(`⏱ ${elapsed}s | ${JSON.stringify(summary)}`);

      // אם יש עוד סניפים — מפעיל את עצמנו אוטומטית (ללא עלות automation)
      if (!summary.cycle_complete) {
        await releaseLock(base44);
        lockReleased = true;
        // מנוחה קצרה לפני ה-batch הבא
        await sleep(2000);
        console.log('🔁 מפעיל את עצמנו לbatch הבא...');
        base44.asServiceRole.functions.invoke('dailyPriceSync', {}).catch(e => console.error('Self-invoke error:', e.message));
        return Response.json({ success: true, elapsed_s: elapsed, self_invoked: true, ...summary });
      }

      return Response.json({ success: true, elapsed_s: elapsed, ...summary });

    } finally {
      if (!lockReleased) await releaseLock(base44);
    }

  } catch (error) {
    console.error('Error:', error.message);
    try { await releaseLock(base44); } catch (_) {}
    return Response.json({ error: error.message }, { status: 500 });
  }
});