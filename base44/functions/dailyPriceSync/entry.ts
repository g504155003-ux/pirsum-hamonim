/**
 * dailyPriceSync — סנכרון מחירי PriceFull → JSON ב-GroceryBranch
 * רץ כל X דקות. בכל ריצה מעבד עד 50 סניפים ושומר cursor.
 * reset מבוצע ע"י resetDailyPriceSync כל בוקר ב-04:00.
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const APP_HOST = 'app--68bc9c6dd094981d49282e0d.base44.app';
const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const MAX_RUNTIME_MS = 2 * 60 * 1000; // 2 דקות — מוודא שאנחנו יוצאים לפני timeout
const MAX_BRANCHES_PER_RUN = 3; // מעט סניפים — קבצי PriceFull גדולים (5-20MB) צורכים הרבה זיכרון
const SLEEP_BETWEEN_BRANCHES = 1000;

const log = (level, msg, data) => {
  const prefix = `[dailyPriceSync]`;
  const line = data ? `${prefix} ${msg} | ${JSON.stringify(data)}` : `${prefix} ${msg}`;
  if (level === 'error') console.error(line);
  else console.log(line);
};

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function withRetry(fn, retries = 3, baseDelay = 2000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err) {
      const msg = err?.message || String(err);
      const isRL = msg.includes('Rate limit') || msg.includes('429');
      const isDNS = msg.includes('ENOTFOUND') || msg.includes('getaddrinfo');
      if ((isRL || isDNS) && i < retries - 1) {
        const delay = baseDelay * Math.pow(2, i);
        console.warn(`[dailyPriceSync] שגיאה זמנית (${isRL ? 'rate limit' : 'DNS'}) — מחכה ${delay}ms לפני ניסיון ${i + 2}/${retries}`);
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
    // אגרסיבי יותר: חותכים buffer גדול גם אם לא מצאנו <Item> פתוח
    if (buffer.length > 200000) buffer = buffer.slice(-5000);
  }
  parseBuffer(buffer + decoder.decode());
  return items;
}

async function getSetting(base44, key) {
  const rows = await withRetry(() => base44.asServiceRole.entities.SystemSetting.filter({ key }));
  return rows.length ? rows[0] : null;
}

async function setSetting(base44, key, value) {
  try {
    const rows = await withRetry(() => base44.asServiceRole.entities.SystemSetting.filter({ key }));
    if (rows.length) {
      await withRetry(() => base44.asServiceRole.entities.SystemSetting.update(rows[0].id, { value: String(value) }));
    } else {
      await withRetry(() => base44.asServiceRole.entities.SystemSetting.create({ key, value: String(value) }));
    }
  } catch (err) {
    log('error', `שגיאה בשמירת setting "${key}"`, { error: err.message });
    // לא זורקים — שמירת cursor לא קריטית מספיק לעצור את הריצה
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
  // אתחול Base44 SDK בצורה שעובדת עם automations ו-isolates
  const bodyText = await req.text().catch(() => '{}');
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
    body: bodyText || null
  });
  const base44 = createClientFromRequest(fixedReq);

  const startTime = Date.now();
  let currentIndex = 0;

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
    currentIndex = cursor;

    log('info', `התחלת ריצה`, { total, cursor, maxPerRun: MAX_BRANCHES_PER_RUN });

    const runLimit = cursor + MAX_BRANCHES_PER_RUN;
    let synced = 0;
    let skipped = 0;
    let failed = 0;

    while (currentIndex < total) {
      // בדיקת מגבלת זמן/כמות — שמירת cursor לפני יציאה
      if (currentIndex >= runLimit || Date.now() - startTime > MAX_RUNTIME_MS) {
        log('info', `עצרנו בגלל מגבלת זמן/כמות`, { stoppedAt: currentIndex, total, runLimit });
        await setSetting(base44, 'dailyPriceSync_cursor', String(currentIndex));
        break;
      }

      const branch = allBranches[currentIndex];
      const branchId = String(branch.branch_id);

      try {
        // שליפת מטאדטה של הקובץ
        const fileInfo = await fetchPriceFullMeta(branchId);

        if (!fileInfo) {
          skipped++;
          currentIndex++;
          continue;
        }

        if (branch.last_full_sync_file === fileInfo.fileName) {
          skipped++;
          currentIndex++;
          continue;
        }

        // הורדה ופירוס
        let items = await downloadAndParse(fileInfo.url);
        const now = new Date().toISOString();
        const productCount = items.length;
        const pricesJson = JSON.stringify(items);
        items = null; // משחרר זיכרון לפני שליחת הבקשה

        // עדכון DB — עם retry על DNS/rate-limit
        await withRetry(() =>
          base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
            prices_data: pricesJson,
            last_full_sync: now,
            last_full_sync_file: fileInfo.fileName,
            product_count: productCount
          })
        );

        log('info', `סניף ${branchId} — עודכן בהצלחה`, { products: productCount, file: fileInfo.fileName });
        synced++;

      } catch (err) {
        // שגיאה בסניף בודד — רושמים ומשך הלאה (לא עוצרים את כל הריצה)
        log('error', `סניף ${branchId} — שגיאה, ממשיך לסניף הבא`, { error: err.message });
        failed++;
      }

      currentIndex++;
      await sleep(SLEEP_BETWEEN_BRANCHES);
    }

    // שמירת cursor אחת בסוף הריצה (אם לא נשמר כבר בגלל break)
    await setSetting(base44, 'dailyPriceSync_cursor', String(currentIndex));

    // אם הגענו לסוף כל הסניפים — מסמנים שסיימנו להיום
    if (currentIndex >= total) {
      log('info', `סיימנו את כל הסניפים להיום!`, { total, synced, skipped, failed });
      await markTodayDone(base44);
    } else {
      log('info', `ריצה הסתיימה`, { processed: currentIndex - cursor, cursor: currentIndex, total, synced, skipped, failed });
    }

    return Response.json({ done: true, cursor: currentIndex, total, allDone: currentIndex >= total, synced, skipped, failed });

  } catch (error) {
    // שגיאה קריטית — מנסים לשמור cursor לפני יציאה
    log('error', `שגיאה קריטית — הריצה נכשלה`, { error: error.message, savedCursor: currentIndex });
    try {
      // משתמשים ב-base44 הקיים (כבר תוקן למעלה)
      await base44.asServiceRole.entities.SystemSetting.filter({ key: 'dailyPriceSync_cursor' })
        .then(rows => {
          if (rows.length) {
            return base44.asServiceRole.entities.SystemSetting.update(rows[0].id, { value: String(currentIndex) });
          }
        });
    } catch (_) { /* לא נוכל לשמור — עוברים הלאה */ }

    return Response.json({ error: error.message, savedCursor: currentIndex }, { status: 500 });
  }
});