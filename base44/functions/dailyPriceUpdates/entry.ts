/**
 * dailyPriceUpdates — סנכרון יומי של עדכוני מחירים מקובצי Price (לא PriceFull) של שופרסל.
 * עבור כל סניף: מוריד את קובץ ה-Price האחרון, ומעדכן את ישות GroceryPrice:
 *  - מוצר קיים שהמחיר שלו השתנה → update
 *  - מוצר שלא קיים בסניף → create
 *  - מוצר קיים שהמחיר זהה → דילוג
 * רץ פעם ביום ב-18:00 שעון ירושלים.
 */

import { createClient } from 'npm:@base44/sdk@0.8.27';

// Build client manually — avoids createClientFromRequest parsing the truncated
// host header sent by EventBridge automations ("-49282e0d.base44.app")
function buildClient(req) {
  const appId = Deno.env.get('BASE44_APP_ID');
  const serviceToken = (req.headers.get('base44-service-authorization') || '').replace('Bearer ', '').trim();
  return createClient({ appId, apiUrl: 'https://app.base44.com', ...(serviceToken ? { serviceToken } : {}) });
}

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
// ⚠️ פלטפורמה הורגת את ה-isolate ב-180 שניות בדיוק (502 ISOLATE_INTERNAL_FAILURE).
// סניף יחיד יכול לקחת 30+ שניות עם rate limits, ולכן:
//  - MAX_RUNTIME_MS = 100s — לא להתחיל סניף חדש אחרי זה
//  - BRANCH_DEADLINE_MS = 135s — דדליין קשיח לעצירה אגרסיבית בתוך סניף שכבר רץ
//  - שמורה של 45 שניות בטחון לפני 180s timeout (לסיום סניף + שמירת cursor + return)
const MAX_RUNTIME_MS = 100 * 1000; // 100 שניות — לא להתחיל סניף חדש אחרי זה
const BRANCH_DEADLINE_MS = 135 * 1000; // 135 שניות — לעצור עיבוד פנימי בתוך סניף
const SLEEP_BETWEEN_BRANCHES = 1500; // מאט בין סניפים כדי להימנע מ-rate limit של Base44
const SLEEP_BETWEEN_DB_OPS = 150;    // השהיה בין פעולות DB באותו סניף
const PAGE_SIZE = 200;

const log = (level, msg, data) => {
  const prefix = `[dailyPriceUpdates]`;
  const line = data ? `${prefix} ${msg} | ${JSON.stringify(data)}` : `${prefix} ${msg}`;
  if (level === 'error') console.error(line);
  else console.log(line);
};

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function withRetry(fn, retries = 5, baseDelay = 3000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err) {
      const msg = err?.message || String(err);
      const isRL = msg.includes('Rate limit') || msg.includes('429');
      const isDNS = msg.includes('ENOTFOUND') || msg.includes('getaddrinfo');
      if ((isRL || isDNS) && i < retries - 1) {
        const delay = baseDelay * Math.pow(2, i);
        console.warn(`[dailyPriceUpdates] שגיאה זמנית (${isRL ? 'rate limit' : 'DNS'}) — מחכה ${delay}ms לפני ניסיון ${i + 2}/${retries}`);
        await sleep(delay);
      } else {
        throw err;
      }
    }
  }
}

/**
 * מאתר את קובץ ה-Price (delta יומי, לא PriceFull) האחרון עבור סניף מסוים.
 * catID=1 בפורטל שופרסל = קבצי Price יומיים (שינויים בלבד).
 * catID=2 = PriceFull, catID=3 = Promo, catID=4 = PromoFull.
 */
async function fetchPriceMeta(branchId) {
  const url = `${SHUFERSAL_BASE}FileObject/UpdateCategory?catID=1&storeId=${branchId}&sort=Time&sortdir=DESC`;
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
    if (!fn) continue;
    const lower = fn.toLowerCase();
    // וידוא — קובץ Price שאינו PriceFull
    if (lower.startsWith('price') && !lower.startsWith('pricefull')) {
      return { url: u, fileName: fn };
    }
  }
  return null;
}

/**
 * מוריד ומפרס קובץ Price.gz → רשימת { barcode, price, name, unit_price }
 */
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
      const name = getTag(block, 'ItemName') || getTag(block, 'ManufacturerItemDescription');
      const unitPrice = parseFloat(getTag(block, 'UnitOfMeasurePrice') || '0');
      if (barcode && price > 0) {
        items.push({
          barcode,
          price,
          name: name || null,
          unit_price: unitPrice > 0 ? unitPrice : null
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
    if (buffer.length > 200000) buffer = buffer.slice(-5000);
  }
  parseBuffer(buffer + decoder.decode());
  return items;
}

/**
 * מעבד סניף יחיד: יוצר/מעדכן רשומות ב-GroceryPrice.
 * מקבל startTime כדי לאפשר עצירה בטוחה אם מתקרבים ל-timeout.
 */
async function processBranch(base44, branch, startTime) {
  const branchId = String(branch.branch_id);
  const isOutOfTime = () => Date.now() - startTime > BRANCH_DEADLINE_MS;

  // 1. שליפת מטאדטה של קובץ ה-Price
  const fileInfo = await fetchPriceMeta(branchId);
  if (!fileInfo) {
    return { branchId, skipped: true, reason: 'no Price file found' };
  }

  // 2. אם כבר עדכנו את אותו קובץ — דילוג
  if (branch.last_price_file === fileInfo.fileName) {
    return { branchId, skipped: true, reason: 'already synced this file' };
  }

  // 3. הורדה ופירוס
  const items = await downloadAndParse(fileInfo.url);
  if (!items.length) {
    return { branchId, skipped: true, reason: 'empty file' };
  }

  // 4. שליפת המחירים הקיימים בסניף — שומרים רק { id, price, product_name } לחיסכון בזיכרון
  const existingMap = new Map();
  let offset = 0;
  while (true) {
    // בדיקת זמן — מונע חריגה אם יש הרבה דפים לסניף
    if (isOutOfTime()) {
      return { branchId, skipped: true, reason: 'out of time during pagination', partial: true };
    }
    const page = await withRetry(() =>
      base44.asServiceRole.entities.GroceryPrice.filter(
        { branch_id: branchId, chain_id: CHAIN_ID },
        'barcode',
        PAGE_SIZE,
        offset
      )
    );
    for (const rec of page) {
      existingMap.set(String(rec.barcode), {
        id: rec.id,
        price: Number(rec.price),
        product_name: rec.product_name
      });
    }
    if (page.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  // 5. השוואה — חלוקה ל-toCreate / toUpdate
  const now = new Date().toISOString();
  const subChain = branch.sub_chain || 'שופרסל';
  const toCreate = [];
  const toUpdate = [];

  for (const it of items) {
    const bc = String(it.barcode);
    const existing = existingMap.get(bc);
    if (!existing) {
      toCreate.push({
        barcode: bc,
        branch_id: branchId,
        chain_id: CHAIN_ID,
        sub_chain: subChain,
        product_name: it.name,
        price: it.price,
        unit_price: it.unit_price,
        price_update_date: now
      });
    } else if (existing.price !== Number(it.price)) {
      toUpdate.push({
        id: existing.id,
        data: {
          price: it.price,
          unit_price: it.unit_price,
          price_update_date: now,
          product_name: it.name || existing.product_name
        }
      });
    }
    // מחיר זהה → דילוג
  }
  // שחרור זיכרון אגרסיבי — המפה לא נחוצה יותר
  existingMap.clear();

  // 6. יצירה ב-bulk — בדיקת זמן בין chunks
  let created = 0;
  let partial = false;
  for (let i = 0; i < toCreate.length; i += PAGE_SIZE) {
    if (isOutOfTime()) {
      log('info', `סניף ${branchId} — עצירה ביצירה בגלל זמן`, { processed: created, remaining: toCreate.length - i });
      partial = true;
      break;
    }
    const chunk = toCreate.slice(i, i + PAGE_SIZE);
    try {
      await withRetry(() => base44.asServiceRole.entities.GroceryPrice.bulkCreate(chunk));
      created += chunk.length;
    } catch (err) {
      // נסיון אחד-אחד אם bulk נכשל (כפילויות)
      for (const rec of chunk) {
        try {
          await withRetry(() => base44.asServiceRole.entities.GroceryPrice.bulkCreate([rec]));
          created++;
        } catch { /* קיים — דילוג */ }
      }
    }
    await sleep(100);
  }

  // 7. עדכונים — אחד-אחד (אין bulkUpdate). בדיקת זמן בכל איטרציה.
  let updated = 0;
  for (const u of toUpdate) {
    if (isOutOfTime()) {
      log('info', `סניף ${branchId} — עצירה בעדכון בגלל זמן`, { processed: updated, remaining: toUpdate.length - updated });
      partial = true;
      break;
    }
    try {
      await withRetry(() => base44.asServiceRole.entities.GroceryPrice.update(u.id, u.data));
      updated++;
      await sleep(SLEEP_BETWEEN_DB_OPS);
    } catch (err) {
      log('error', `סניף ${branchId} — כשל בעדכון רשומה`, { id: u.id, error: err.message });
    }
  }

  // 8. עדכון מטאדטה ב-GroceryBranch — רק אם סיימנו את הסניף במלואו
  // (אחרת בריצה הבאה הקובץ ייחשב "כבר מעודכן" ונדלג עליו עם רשומות חסרות)
  if (!partial) {
    await withRetry(() =>
      base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
        last_price_file: fileInfo.fileName,
        last_price_update: now,
        last_daily_update: now,
        last_daily_created: created,
        last_daily_updated: updated
      })
    );
  }

  return {
    branchId,
    file: fileInfo.fileName,
    total_in_file: items.length,
    created,
    updated,
    partial,
    unchanged: items.length - created - updated
  };
}

// ─── ניהול cursor ב-SystemSetting (כדי להמשיך מאיפה שהפסקנו) ───
async function getCursor(base44) {
  const rows = await withRetry(() => base44.asServiceRole.entities.SystemSetting.filter({ key: 'dailyPriceUpdates_cursor' }));
  return rows.length ? parseInt(rows[0].value || '0', 10) || 0 : 0;
}
async function setCursor(base44, value) {
  try {
    const rows = await withRetry(() => base44.asServiceRole.entities.SystemSetting.filter({ key: 'dailyPriceUpdates_cursor' }));
    if (rows.length) {
      await withRetry(() => base44.asServiceRole.entities.SystemSetting.update(rows[0].id, { value: String(value) }));
    } else {
      await withRetry(() => base44.asServiceRole.entities.SystemSetting.create({ key: 'dailyPriceUpdates_cursor', value: String(value) }));
    }
  } catch (err) {
    log('error', `שגיאה בשמירת cursor`, { error: err.message });
  }
}

Deno.serve(async (req) => {
  const base44 = buildClient(req);
  const startTime = Date.now();
  let totalCreated = 0;
  let totalUpdated = 0;
  let synced = 0;
  let skipped = 0;
  let failed = 0;
  let currentIndex = 0;

  try {
    const allBranches = await withRetry(() =>
      base44.asServiceRole.entities.GroceryBranch.filter(
        { chain_id: CHAIN_ID, is_active: true },
        'branch_id',
        1000
      )
    );

    const total = allBranches.length;
    let cursor = await getCursor(base44);
    if (cursor >= total) cursor = 0; // מתחילים מההתחלה במחזור הבא
    currentIndex = cursor;

    log('info', `התחלת ריצה`, { total, startFrom: cursor });

    while (currentIndex < total) {
      // בדיקת מגבלת זמן — שמירת cursor לפני יציאה
      if (Date.now() - startTime > MAX_RUNTIME_MS) {
        log('info', `עצרנו בגלל מגבלת זמן`, { stoppedAt: currentIndex, total });
        break;
      }

      const branch = allBranches[currentIndex];
      const branchId = String(branch.branch_id);

      try {
        const r = await processBranch(base44, branch, startTime);
        if (r.skipped) {
          skipped++;
        } else {
          synced++;
          totalCreated += r.created || 0;
          totalUpdated += r.updated || 0;
          log('info', `סניף ${branchId} — ${r.partial ? 'עודכן חלקית' : 'עודכן'}`, {
            file: r.file,
            created: r.created,
            updated: r.updated,
            unchanged: r.unchanged,
            partial: r.partial
          });
          // אם הסניף לא הסתיים — לא להתקדם ב-cursor, נחזור אליו בריצה הבאה
          if (r.partial) {
            await setCursor(base44, currentIndex);
            break;
          }
        }
      } catch (err) {
        log('error', `סניף ${branchId} — שגיאה, ממשיך לסניף הבא`, { error: err.message });
        failed++;
      }

      currentIndex++;
      await sleep(SLEEP_BETWEEN_BRANCHES);
    }

    // שמירת cursor לסיום (גם אם הגענו לסוף — בריצה הבאה יחזור ל-0)
    await setCursor(base44, currentIndex);

    log('info', `ריצה הסתיימה`, { processed: currentIndex - cursor, cursor: currentIndex, total, synced, skipped, failed, totalCreated, totalUpdated });

    return Response.json({
      done: true,
      cursor: currentIndex,
      total,
      allDone: currentIndex >= total,
      synced,
      skipped,
      failed,
      totalCreated,
      totalUpdated,
      elapsed_ms: Date.now() - startTime
    });

  } catch (error) {
    const msg = error?.message || String(error);
    const isPlatformDnsBug = msg.includes('ENOTFOUND') || msg.includes('getaddrinfo');
    log('error', `שגיאה קריטית`, { error: msg, isPlatformDnsBug, savedCursor: currentIndex });

    // שמירת cursor לפני יציאה
    try { await setCursor(base44, currentIndex); } catch { /* ignore */ }

    // אם זו בעיית DNS של הפלטפורמה — מחזירים 200 כדי שהאוטומציה לא תסומן ככשלון
    if (isPlatformDnsBug) {
      return Response.json({
        skipped: true,
        reason: 'platform DNS issue — will retry on next run',
        savedCursor: currentIndex,
        synced,
        failed
      });
    }

    return Response.json({ error: msg, savedCursor: currentIndex, synced, failed }, { status: 500 });
  }
});