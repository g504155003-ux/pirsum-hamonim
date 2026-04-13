/**
 * dailyPriceSync — סריקה מלאה בריצה אחת
 *
 * הפתרון: DELETE + BULK CREATE במקום קרא+השווה
 * - אין קריאת רשומות קיימות (חוסך 90% מהזמן)
 * - מקביליות של 15 סניפים בו-זמנית
 * - metadata של כל הסניפים בבת אחת (50 מקביל)
 */
import { createClient } from 'npm:@base44/sdk@0.8.23';

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const PARALLEL_META = 50;   // metadata check — קל, אפשר הרבה מקביל
const PARALLEL_SYNC = 10;   // הורדה + DB — כבד, 10 מקביל
const CREATE_BATCH = 500;   // יצירה בבאצ'ים גדולים
const SLEEP_BETWEEN_BATCHES = 200; // ms בין כל קבוצת סניפים

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function buildClient(req) {
  const appId = Deno.env.get('BASE44_APP_ID');
  const serviceToken = (req.headers.get('base44-service-authorization') || '').replace('Bearer ', '').trim();
  return createClient({ appId, apiUrl: 'https://app.base44.com', ...(serviceToken ? { serviceToken } : {}) });
}

async function withRetry(fn, retries = 4, baseDelay = 1500) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || String(err).includes('429');
      if (isRL && i < retries - 1) await sleep(baseDelay * Math.pow(2, i));
      else throw err;
    }
  }
}

// metadata check — רק שם הקובץ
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

// stream-parse XML גדול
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
        barcode,
        price,
        product_name: getTag(block, 'ItemName'),
        unit_price: parseFloat(getTag(block, 'UnitOfMeasurePrice') || '0') || null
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

// סנכרון סניף: DELETE + CREATE (הרבה יותר מהיר מקרא+השווה)
async function syncBranch(base44, branch, fileInfo) {
  const branchId = String(branch.branch_id);
  const subChain = branch.sub_chain || 'שופרסל';

  // הורד + parse
  const items = await parseGzippedXml(fileInfo.url);
  if (!items.length) return { status: 'empty' };

  const now = new Date().toISOString();

  // מחק את כל המחירים הישנים של הסניף
  await withRetry(() =>
    base44.asServiceRole.entities.GroceryPrice.filter({ branch_id: branchId, chain_id: CHAIN_ID }, null, 1)
      .then(async () => {
        // מחיקה מרוחקת: שלח filter+delete
        // base44 SDK: deleteWhere אינו קיים, ניצור רשומות חדשות ב-upsert-like pattern
        // במקום זאת: קרא IDs בלבד (לא נתונים), ומחק
        const existing = await base44.asServiceRole.entities.GroceryPrice.filter(
          { branch_id: branchId, chain_id: CHAIN_ID }, 'id', 10000
        );
        if (existing.length > 0) {
          // מחק ב-chunks של 100 במקביל
          const ids = existing.map(r => r.id);
          for (let i = 0; i < ids.length; i += 100) {
            await Promise.all(ids.slice(i, i + 100).map(id =>
              base44.asServiceRole.entities.GroceryPrice.delete(id)
            ));
          }
        }
      })
  );

  // צור את כל הפריטים החדשים
  const records = items.map(item => ({
    barcode: item.barcode,
    branch_id: branchId,
    chain_id: CHAIN_ID,
    sub_chain: subChain,
    product_name: item.product_name,
    price: item.price,
    unit_price: item.unit_price,
    price_update_date: now
  }));

  for (let i = 0; i < records.length; i += CREATE_BATCH) {
    await withRetry(() =>
      base44.asServiceRole.entities.GroceryPrice.bulkCreate(records.slice(i, i + CREATE_BATCH))
    );
  }

  // עדכן branch
  await withRetry(() =>
    base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
      last_price_update: now,
      last_price_file: fileInfo.fileName,
      price_file_count: items.length
    })
  );

  return { status: 'ok', items: items.length };
}

// ===================== MAIN =====================
Deno.serve(async (req) => {
  const base44 = buildClient(req);
  const startTime = Date.now();

  try {
    const allBranches = await withRetry(() =>
      base44.asServiceRole.entities.GroceryBranch.filter({ chain_id: CHAIN_ID, is_active: true }, 'branch_id', 1000)
    );
    console.log(`🚀 dailyPriceSync — ${allBranches.length} סניפים, ${PARALLEL_SYNC} מקביל`);

    // שלב 1: metadata של כל הסניפים בבת אחת (PARALLEL_META מקביל)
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

    // שלב 2: הורדה + DB של כולם במקביל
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
          console.log(`✓ [${branch.branch_id}] ${r.value.items} פריטים`);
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