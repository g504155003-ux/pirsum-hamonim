/**
 * dailyPriceSync — סנכרון מחירי PriceFull → JSON ב-GroceryBranch
 * כשמסיים את כל הסניפים ליום הנוכחי — מכבה את האוטומציה של עצמו.
 */

import { createClient } from 'npm:@base44/sdk@0.8.25';

const DAILY_SYNC_AUTOMATION_ID = '69dc9ebc7cdaab718aa3c574';

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const MAX_RUNTIME_MS = 2.8 * 60 * 1000;
const MAX_BRANCHES_PER_RUN = 50;
const SLEEP_BETWEEN_BRANCHES = 300;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function withRetry(fn, retries = 4, baseDelay = 2000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || String(err).includes('429');
      if (isRL && i < retries - 1) {
        await sleep(baseDelay * Math.pow(2, i));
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

async function saveCursor(base44, index) {
  await setSetting(base44, 'dailyPriceSync_cursor', index);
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

async function disableSelfAutomation(base44) {
  try {
    await base44.asServiceRole.automations.update(DAILY_SYNC_AUTOMATION_ID, { is_active: false });
    console.log('🔴 האוטומציה כובתה — סיום לכל הסניפים להיום');
  } catch (err) {
    console.log('⚠️ לא הצלחתי לכבות את האוטומציה:', err.message);
  }
}

Deno.serve(async (req) => {
  const appId = Deno.env.get('BASE44_APP_ID');
  const serviceToken = (req.headers.get('base44-service-authorization') || '').replace('Bearer ', '').trim();

  const base44 = createClient({
    appId,
    apiUrl: 'https://app.base44.com',
    ...(serviceToken ? { serviceToken } : {})
  });

  const startTime = Date.now();

  try {
    // בדיקה אם כבר סיימנו לסנכרן את כל הסניפים להיום
    if (await isTodayDone(base44)) {
      console.log('✅ כבר סיימנו לסנכרן את כל הסניפים להיום — יוצאים');
      await disableSelfAutomation(base44);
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

    console.log(`🚀 dailyPriceSync | ${total} סניפים | מתחיל מ-${cursor}`);

    let i = cursor;

    const runLimit = cursor + MAX_BRANCHES_PER_RUN;

    while (i < total) {
      if (i >= runLimit || Date.now() - startTime > MAX_RUNTIME_MS) {
        console.log(`⏰ עצרנו ב-${i}/${total}`);
        break;
      }

      const branch = allBranches[i];
      const branchId = String(branch.branch_id);

      try {
        const fileInfo = await fetchPriceFullMeta(branchId);

        if (!fileInfo) {
          i++;
          continue;
        }

        if (branch.last_full_sync_file === fileInfo.fileName) {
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

        console.log(`✅ ${branchId} | ${items.length}`);

      } catch (err) {
        console.log(`❌ ${branchId} | ${err.message}`);
      }

      i++;
      await saveCursor(base44, i);
      await sleep(SLEEP_BETWEEN_BRANCHES);
    }

    // אם הגענו לסוף כל הסניפים — מסמנים שסיימנו ומכבים את האוטומציה
    if (i >= total) {
      console.log(`🎉 סיימנו את כל ${total} הסניפים להיום!`);
      await markTodayDone(base44);
      await disableSelfAutomation(base44);
    }

    return Response.json({ done: true, cursor: i, allDone: i >= total });

  } catch (error) {
    console.error('Fatal:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});