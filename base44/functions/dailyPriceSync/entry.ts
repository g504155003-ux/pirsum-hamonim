/**
 * dailyPriceSync — שלב 1: הורדה מהירה + שמירת JSON
 *
 * הפתרון לבעיית timeout:
 * - במקום לכתוב אלפי רשומות GroceryPrice, שומר JSON אחד בשדה prices_data של GroceryBranch
 * - מהיר מאוד — עמיד בפני timeout של 3 דקות
 * - שלב 2 (פירוק ל-GroceryPrice) מבוצע על ידי decomposePrices שרץ ברקע
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const PARALLEL_META = 50;
const PARALLEL_SYNC = 15;
const SLEEP_BETWEEN_BATCHES = 150;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function withRetry(fn, retries = 4, baseDelay = 1500) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || String(err).includes('429');
      if (isRL && i < retries - 1) await sleep(baseDelay * Math.pow(2, i));
      else throw err;
    }
  }
}

async function fetchPriceFile(branchId) {
  const url = `${SHUFERSAL_BASE}FileObject/UpdateCategory?catID=1&storeId=${branchId}&sort=Time&sortdir=DESC`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'Mozilla/5.0' } });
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

async function parseGzippedXml(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ds = new DecompressionStream('gzip');
  res.body.pipeTo(ds.writable).catch(() => {});
  const reader = ds.readable.getReader();
  const decoder = new TextDecoder('utf-8');
  const items = [];
  let buffer = '';
  const getTag = (b, t) => { const x = b.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)<\\/${t}>`, 'i')); return x ? x[1].trim() : null; };
  const flush = (buf) => {
    let s;
    while ((s = buf.indexOf('<Item>')) !== -1) {
      const e = buf.indexOf('</Item>', s);
      if (e === -1) break;
      const block = buf.slice(s + 6, e);
      buf = buf.slice(e + 7);
      const barcode = getTag(block, 'ItemCode') || getTag(block, 'Barcode');
      const price = parseFloat(getTag(block, 'ItemPrice') || '0');
      if (barcode && price) items.push({
        b: barcode,
        p: price,
        n: getTag(block, 'ItemName'),
        u: parseFloat(getTag(block, 'UnitOfMeasurePrice') || '0') || null
      });
    }
    return buf;
  };
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    buffer = flush(buffer);
    if (buffer.length > 300000 && buffer.indexOf('<Item>') === -1) buffer = '';
  }
  flush(buffer + decoder.decode());
  return items;
}

// שמור JSON ישירות בסניף — מהיר מאוד
async function syncBranch(base44, branch, fileInfo) {
  const items = await parseGzippedXml(fileInfo.url);
  if (!items.length) return { status: 'empty' };

  const now = new Date().toISOString();

  await withRetry(() =>
    base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
      prices_data: JSON.stringify(items),
      prices_data_updated_at: now,
      last_price_update: now,
      last_price_file: fileInfo.fileName,
      price_file_count: items.length
    })
  );

  return { status: 'ok', items: items.length };
}

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const startTime = Date.now();

  try {
    const user = await base44.auth.me();
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const allBranches = await withRetry(() =>
      base44.asServiceRole.entities.GroceryBranch.filter({ chain_id: CHAIN_ID, is_active: true }, 'branch_id', 1000)
    );
    console.log(`🚀 dailyPriceSync (JSON mode) — ${allBranches.length} סניפים`);

    // שלב 1: metadata של כל הסניפים
    const toSync = [];
    const noFile = [];

    for (let i = 0; i < allBranches.length; i += PARALLEL_META) {
      const chunk = allBranches.slice(i, i + PARALLEL_META);
      const results = await Promise.allSettled(
        chunk.map(b => fetchPriceFile(b.branch_id).then(fi => ({ branch: b, fileInfo: fi })))
      );
      for (const r of results) {
        if (r.status === 'fulfilled' && r.value.fileInfo) toSync.push(r.value);
        else noFile.push(r.value?.branch?.branch_id || '?');
      }
      await sleep(100);
    }

    console.log(`📋 metadata: ${toSync.length} קבצים נמצאו, ${noFile.length} ללא קובץ`);

    // שלב 2: הורדה + שמירת JSON
    const summary = { success: 0, failed: 0, total_items: 0, errors: [] };

    for (let i = 0; i < toSync.length; i += PARALLEL_SYNC) {
      const chunk = toSync.slice(i, i + PARALLEL_SYNC);
      const results = await Promise.allSettled(
        chunk.map(({ branch, fileInfo }) => syncBranch(base44, branch, fileInfo))
      );
      for (let j = 0; j < results.length; j++) {
        const r = results[j];
        const { branch } = chunk[j];
        if (r.status === 'fulfilled' && r.value.status === 'ok') {
          summary.success++;
          summary.total_items += r.value.items;
        } else {
          summary.failed++;
          const err = r.reason?.message || r.value?.status || 'unknown';
          summary.errors.push({ branch_id: branch.branch_id, error: err });
          console.error(`✗ [${branch.branch_id}] ${err}`);
        }
      }
      const elapsed = Math.round((Date.now() - startTime) / 1000);
      console.log(`⏱ ${elapsed}s — ${i + chunk.length}/${toSync.length} סניפים`);
      await sleep(SLEEP_BETWEEN_BATCHES);
    }

    const elapsed = Math.round((Date.now() - startTime) / 1000);
    const result = { done: true, elapsed_s: elapsed, total_branches: allBranches.length, no_file: noFile.length, ...summary };
    console.log(`🎉 הושלם! ${JSON.stringify(result)}`);
    return Response.json(result);

  } catch (error) {
    console.error('Fatal error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});