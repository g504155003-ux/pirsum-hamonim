/**
 * dailyPriceSync — גרסה משודרגת (מהירה + מקבילית + בטוחה)
 */

import { createClient } from 'npm:@base44/sdk@0.8.25';

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';

// 🔥 ניהול זמן חכם
const MAX_RUNTIME_MS = 2.3 * 60 * 1000; // 2.3 דקות
const SAFETY_BUFFER_MS = 15000; // 15 שניות ביטחון

// 🚀 מקביליות (שחק עם זה לפי ביצועים)
const CONCURRENCY = 5;

// 💤 הפסקה קטנה בין batches
const SLEEP_BETWEEN_BATCH = 200;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// 🔁 retry חכם
async function withRetry(fn, retries = 3, baseDelay = 1500) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); }
    catch (err) {
      const isRetryable =
        String(err).includes('429') ||
        String(err).includes('timeout');

      if (isRetryable && i < retries - 1) {
        await sleep(baseDelay * Math.pow(2, i));
      } else throw err;
    }
  }
}

// 📄 מביא metadata
async function fetchPriceFullMeta(branchId) {
  const url = `${SHUFERSAL_BASE}FileObject/UpdateCategory?catID=2&storeId=${branchId}&sort=Time&sortdir=DESC`;

  const res = await fetch(url, {
    signal: AbortSignal.timeout(10000),
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });

  if (!res.ok) return null;

  const html = await res.text();
  if (html.includes('Just a moment')) return null;

  const match = html.match(/href="(https?:\/\/[^"]+PriceFull[^"]+\.gz)"/i);
  if (!match) return null;

  const urlFile = match[1].replace(/&amp;/g, '&');
  const fileName = urlFile.split('/').pop();

  return { url: urlFile, fileName };
}

// 📦 הורדה + parsing עם timeout
async function downloadAndParseSafe(url) {
  return Promise.race([
    downloadAndParse(url),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('parse_timeout')), 40000)
    )
  ]);
}

// 📦 parsing (שלך כמעט ללא שינוי)
async function downloadAndParse(fileUrl) {
  const res = await fetch(fileUrl, {
    signal: AbortSignal.timeout(40000)
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const ds = new DecompressionStream('gzip');
  res.body.pipeTo(ds.writable).catch(() => {});

  const reader = ds.readable.getReader();
  const decoder = new TextDecoder('utf-8');

  const items = [];
  let buffer = '';

  const getTag = (block, tag) => {
    const x = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
    return x ? x[1].trim() : null;
  };

  const parseBuffer = (buf) => {
    let start;
    while ((start = buf.indexOf('<Item>')) !== -1) {
      const end = buf.indexOf('</Item>', start);
      if (end === -1) break;

      const block = buf.slice(start + 6, end);
      buf = buf.slice(end + 7);

      const barcode = getTag(block, 'ItemCode') || getTag(block, 'Barcode');
      const price = parseFloat(getTag(block, 'ItemPrice') || '0');

      if (barcode && price > 0) {
        items.push({
          b: barcode,
          p: price,
          u: parseFloat(getTag(block, 'UnitOfMeasurePrice') || '0') || null
        });
      }
    }
    return buf;
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    buffer = parseBuffer(buffer);

    if (buffer.length > 300000 && buffer.indexOf('<Item>') === -1) buffer = '';
  }

  parseBuffer(buffer + decoder.decode());
  return items;
}

// 📍 cursor
async function getCursor(base44) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key: 'dailyPriceSync_cursor' });
  return rows.length ? parseInt(rows[0].value || '0', 10) : 0;
}

async function saveCursor(base44, index) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key: 'dailyPriceSync_cursor' });

  if (rows.length) {
    await base44.asServiceRole.entities.SystemSetting.update(rows[0].id, { value: String(index) });
  } else {
    await base44.asServiceRole.entities.SystemSetting.create({ key: 'dailyPriceSync_cursor', value: String(index) });
  }
}

// 🔥 עיבוד סניף בודד
async function processBranch(base44, branch, startTime) {
  const branchId = String(branch.branch_id);

  // ⛔ עצירה חכמה
  if (Date.now() - startTime > MAX_RUNTIME_MS - SAFETY_BUFFER_MS) {
    throw new Error('TIMEOUT_STOP');
  }

  const fileInfo = await fetchPriceFullMeta(branchId);
  if (!fileInfo) return { type: 'no_file' };

  if (branch.last_full_sync_file === fileInfo.fileName) {
    return { type: 'skipped' };
  }

  const items = await downloadAndParseSafe(fileInfo.url);
  if (!items.length) return { type: 'failed' };

  const now = new Date().toISOString();

  await withRetry(() =>
    base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
      prices_data: JSON.stringify(items),
      prices_data_updated_at: now,
      last_full_sync: now,
      last_full_sync_file: fileInfo.fileName,
      product_count: items.length,
    })
  );

  return { type: 'success', count: items.length };
}

// 🌐 MAIN
Deno.serve(async (req) => {
  const appId = Deno.env.get('BASE44_APP_ID');
  const serviceToken = (req.headers.get('base44-service-authorization') || '').replace('Bearer ', '').trim();

  const base44 = createClient({
    appId,
    apiUrl: 'https://app.base44.com',
    ...(serviceToken ? { serviceToken } : {}),
  });

  const startTime = Date.now();

  try {
    const branches = await base44.asServiceRole.entities.GroceryBranch.filter(
      { chain_id: CHAIN_ID, is_active: true },
      'branch_id',
      1000
    );

    const total = branches.length;
    let i = await getCursor(base44);

    console.log(`🚀 מתחיל מ-${i}/${total}`);

    let success = 0;

    while (i < total) {
      if (Date.now() - startTime > MAX_RUNTIME_MS - SAFETY_BUFFER_MS) break;

      const batch = branches.slice(i, i + CONCURRENCY);

      const results = await Promise.allSettled(
        batch.map(b => processBranch(base44, b, startTime))
      );

      results.forEach(r => {
        if (r.status === 'fulfilled' && r.value.type === 'success') {
          success++;
        }
      });

      i += CONCURRENCY;

      await saveCursor(base44, i);

      await sleep(SLEEP_BETWEEN_BATCH);
    }

    const done = i >= total;
    await saveCursor(base44, done ? 0 : i);

    console.log(`🏁 עצר ב-${i}/${total} | הצלחות: ${success}`);

    return Response.json({ success, cursor: i, done });

  } catch (err) {
    console.error(err);
    return Response.json({ error: err.message }, { status: 500 });
  }
});