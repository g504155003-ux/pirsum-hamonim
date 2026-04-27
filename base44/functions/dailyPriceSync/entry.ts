/**
 * dailyPriceSync — סנכרון מחירי PriceFull → JSON ב-GroceryBranch
 * רץ כל X דקות. בכל ריצה מעבד עד 50 סניפים ושומר cursor.
 * reset מבוצע ע"י resetDailyPriceSync כל בוקר ב-04:00.
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const MAX_RUNTIME_MS = 2.8 * 60 * 1000;
const MAX_BRANCHES_PER_RUN = 50;
const SLEEP_BETWEEN_BRANCHES = 300;

const log = (level, msg, data) => {
  const prefix = `[dailyPriceSync]`;
  const line = data ? `${prefix} ${msg} | ${JSON.stringify(data)}` : `${prefix} ${msg}`;
  if (level === 'error') console.error(line);
  else console.log(line);
};

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function withRetry(fn, retries = 4, baseDelay = 2000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || String(err).includes('429');
      if (isRL && i < retries - 1) {
        const delay = baseDelay * Math.pow(2, i);
        log('warn', `Rate limit — מחכה ${delay}ms לפני ניסיון ${i + 2}/${retries}`);
        await sleep(delay);
      } else {
        throw err;
      }
    }
  }
}

async function fetchPriceFullMeta(branchId) {
  const url = `${SHUFERSAL_BASE}FileObject/UpdateCategory?catID=2&storeId=${branchId}&sort=Time&sortdir=DESC`;

  const res = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PriceBot/1.0)' }
  });

  if (!res.ok) return null;

  const html = await res.text();

  if (html.includes('Just a moment') || html.includes('Enable JavaScript and cookies')) return null;

  const re = /href="(https?:\/\/[^"]+)"/gi;
  let m;

  while ((m = re.exec(html)) !== null) {
    const u = m[1].replace(/&amp;/g, '&');
    const pathPart = u.split('?')[0];
    const fn = (pathPart.match(/\/([^/]+\.gz)$/i) || [])[1];

    if (fn && fn.toLowerCase().startsWith('pricefull')) {
      return { url: u, fileName: fn };
    }
  }

  return null;
}

async function downloadAndParse(fileUrl) {
  const res = await fetch(fileUrl, {
    signal: AbortSignal.timeout(50000),
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PriceBot/1.0)' }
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
          n: getTag(block, 'ItemName'),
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

    if (buffer.length > 400000 && buffer.indexOf('<Item>') === -1) buffer = '';
  }

  parseBuffer(buffer + decoder.decode());
  return items;
}

async function getSetting(base44, key) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key });
  return rows.length ? rows[0] : null;
}

async function setSetting(base44, key, value) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key });
  if (rows.length) {
    await base44.asServiceRole.entities.SystemSetting.update(rows[0].id, { value: String(value) });
  } else {
    await base44.asServiceRole.entities.SystemSetting.create({ key, value: String(value) });
  }
}

async function getCursor(base44) {
  const row = await getSetting(base44, 'dailyPriceSync_cursor');
  return parseInt(row?.value || '0', 10) || 0;
}

async function isTodayDone(base44) {
  const row = await getSetting(base44, 'dailyPriceSync_done_date');
  if (!row || !row.value) return false;
  const today = new Date().toISOString().slice(0, 10);
  return row.value === today;
}

async function markTodayDone(base44) {
  const today = new Date().toISOString().slice(0, 10);
  await setSetting(base44, 'dailyPriceSync_done_date', today);
}

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  const startTime = Date.now();

  try {
    // אם כבר סיימנו להיום — לא עושים כלום
    if (await isTodayDone(base44)) {
      log('info', 'כבר סיימנו לסנכרן את כל הסניפים להיום — יוצאים');
      return Response.json({ done: true, message: 'Already completed today' });
    }

    const allBranches = await withRetry(() =>
      base44.asServiceRole.entities.GroceryBranch.filter(
        { chain_id: CHAIN_ID, is_active: true },
        'branch_id',
        1000
      )
    );

    const total = allBranches.length;
    let cursor = await getCursor(base44);
    if (cursor >= total) cursor = 0;

    log('info', `התחלת ריצה`, { total, cursor, maxPerRun: MAX_BRANCHES_PER_RUN });

    let i = cursor;
    const runLimit = cursor + MAX_BRANCHES_PER_RUN;
    let synced = 0;
    let skipped = 0;
    let failed = 0;

    while (i < total) {
      if (i >= runLimit || Date.now() - startTime > MAX_RUNTIME_MS) {
        log('info', `עצרנו בגלל מגבלת זמן/כמות`, { stoppedAt: i, total, runLimit });
        break;
      }

      const branch = allBranches[i];
      const branchId = String(branch.branch_id);

      try {
        const fileInfo = await fetchPriceFullMeta(branchId);

        if (!fileInfo) {
          log('info', `סניף ${branchId} — לא נמצא קובץ PriceFull, דילוג`);
          skipped++;
          i++;
          continue;
        }

        if (branch.last_full_sync_file === fileInfo.fileName) {
          skipped++;
          i++;
          continue;
        }

        const items = await downloadAndParse(fileInfo.url);
        const now = new Date().toISOString();

        await withRetry(() =>
          base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
            prices_data: JSON.stringify(items),
            last_full_sync: now,
            last_full_sync_file: fileInfo.fileName,
            product_count: items.length
          })
        );

        log('info', `סניף ${branchId} — עודכן בהצלחה`, { products: items.length, file: fileInfo.fileName });
        synced++;

      } catch (err) {
        log('error', `סניף ${branchId} — שגיאה`, { error: err.message });
        failed++;
      }

      i++;
      await sleep(SLEEP_BETWEEN_BRANCHES);
    }

    // שמירת cursor פעם אחת בסוף הריצה
    await setSetting(base44, 'dailyPriceSync_cursor', String(i));

    // אם הגענו לסוף — מסמנים שסיימנו להיום
    if (i >= total) {
      log('info', `סיימנו את כל הסניפים להיום!`, { total, synced, skipped, failed });
      await markTodayDone(base44);
    } else {
      log('info', `ריצה הסתיימה`, { processed: i - cursor, cursor: i, total, synced, skipped, failed });
    }

    return Response.json({ done: true, cursor: i, total, allDone: i >= total, synced, skipped, failed });

  } catch (error) {
    log('error', `שגיאה קריטית — הריצה נכשלה`, { error: error.message });
    return Response.json({ error: error.message }, { status: 500 });
  }
});