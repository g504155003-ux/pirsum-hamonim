/**
 * dailyPriceSync — סריקה מלאה של כל סניפי שופרסל בריצה אחת
 * פשוט ואמין: לולאה אחת, ללא self-invoke, ללא batch/cursor
 * רוב הסניפים ידולגו (אותו קובץ) — רק אלה שהשתנו יורדים
 */
import { createClient } from 'npm:@base44/sdk@0.8.23';

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const PARALLEL_META = 5;   // כמה metadata checks מקביל (קל)
const PARALLEL_DL = 1;     // כמה הורדות XML מקביל (כבד)
const CREATE_BATCH = 200;
const UPDATE_BATCH = 50;
const SLEEP_MS = 500;       // מנוחה בין כל הורדה

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function buildClient(req) {
  const appId = Deno.env.get('BASE44_APP_ID');
  const serviceToken = (req.headers.get('base44-service-authorization') || '').replace('Bearer ', '').trim();
  return createClient({ appId, apiUrl: 'https://app.base44.com', ...(serviceToken ? { serviceToken } : {}) });
}

async function withRetry(fn, retries = 4, baseDelay = 2000) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || String(err).includes('429');
      if (isRL && i < retries - 1) { await sleep(baseDelay * Math.pow(2, i)); }
      else throw err;
    }
  }
}

// בדיקת metadata בלבד — האם יש קובץ חדש?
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

// Stream-parse XML גדול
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

async function syncBranch(base44, branch, fileInfo) {
  const branchId = branch.branch_id;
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
    last_price_update: now, last_price_file: fileInfo.fileName, price_file_count: items.length
  }));

  return { status: 'ok', created: toCreate.length, updated: toUpdate.length, items: items.length };
}

// ===================== MAIN =====================
Deno.serve(async (req) => {
  const bodyText = await req.text().catch(() => '{}');
  let body = {};
  try { body = JSON.parse(bodyText || '{}'); } catch (_) {}

  const base44 = buildClient(req);
  const startTime = Date.now();

  try {
    const allBranches = await withRetry(() =>
      base44.asServiceRole.entities.GroceryBranch.filter({ chain_id: CHAIN_ID, is_active: true }, 'branch_id', 1000)
    );
    console.log(`🚀 Daily Price Sync — ${allBranches.length} סניפים`);

    const summary = { success: 0, skipped: 0, no_file: 0, failed: 0, errors: [] };

    // שלב 1: סריקת metadata מקבילה — מי שינה קובץ?
    const toDownload = [];
    for (let i = 0; i < allBranches.length; i += PARALLEL_META) {
      const chunk = allBranches.slice(i, i + PARALLEL_META);
      const results = await Promise.allSettled(
        chunk.map(branch => fetchPriceFileForBranch(branch.branch_id).then(fi => ({ branch, fileInfo: fi })))
      );
      for (const r of results) {
        if (r.status !== 'fulfilled' || !r.value.fileInfo) { summary.no_file++; continue; }
        const { branch, fileInfo } = r.value;
        if (branch.last_price_file === fileInfo.fileName) { summary.skipped++; continue; }
        toDownload.push({ branch, fileInfo });
      }
      await sleep(100);
    }

    console.log(`🔍 metadata הסתיים: ${toDownload.length} סניפים עם קובץ חדש, ${summary.skipped} ידולגו`);

    // שלב 2: הורדה + DB רק לסניפים שהשתנו
    for (let i = 0; i < toDownload.length; i += PARALLEL_DL) {
      const chunk = toDownload.slice(i, i + PARALLEL_DL);
      const results = await Promise.allSettled(
        chunk.map(({ branch, fileInfo }) => syncBranch(base44, branch, fileInfo))
      );
      for (let j = 0; j < results.length; j++) {
        const r = results[j];
        const { branch } = chunk[j];
        if (r.status === 'fulfilled' && r.value.status === 'ok') {
          summary.success++;
          console.log(`✓ [${branch.branch_id}] ${r.value.created}c ${r.value.updated}u`);
        } else {
          summary.failed++;
          const err = r.reason?.message || r.value?.status || 'unknown';
          summary.errors.push({ branch_id: branch.branch_id, error: err });
          console.error(`✗ [${branch.branch_id}] ${err}`);
        }
      }
      await sleep(SLEEP_MS);
    }

    const elapsed = Math.round((Date.now() - startTime) / 1000);
    console.log(`🎉 הושלם! ${elapsed}s | ${JSON.stringify(summary)}`);

    return Response.json({ done: true, elapsed_s: elapsed, total_branches: allBranches.length, ...summary });

  } catch (error) {
    console.error('Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});