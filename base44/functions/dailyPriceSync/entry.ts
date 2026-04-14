/**
 * dailyPriceSync — סנכרון מחירי PriceFull → JSON ב-GroceryBranch
 *
 * לוגיקה:
 * - קורא cursor (SystemSetting key='dailyPriceSync_cursor') — מאיזה סניף להתחיל
 * - לכל סניף בתורו: מביא metadata → מוריד → מפרסר → שומר JSON בשדה prices_data
 * - שומר cursor אחרי כל סניף
 * - עוצר אחרי 2.8 דקות (שמרנות)
 * - כשמסיים את כל הסניפים — מאפס cursor (סיבוב חדש)
 *
 * האוטומציה רצה כל 5 דקות.
 * ~5-10 שניות לסניף → ~20-30 סניפים בריצה → ~15-20 ריצות לסיבוב מלא
 */
import { createClient } from 'npm:@base44/sdk@0.8.25';

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const MAX_RUNTIME_MS = 2.8 * 60 * 1000; // 2.8 דקות — שמרנות
const SLEEP_BETWEEN_BRANCHES = 300; // מרווח קטן בין סניפים

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function withRetry(fn, retries = 4, baseDelay = 2000) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || String(err).includes('429');
      if (isRL && i < retries - 1) {
        await sleep(baseDelay * Math.pow(2, i));
      } else throw err;
    }
  }
}

// מביא את ה-URL של קובץ PriceFull לסניף (catID=2)
async function fetchPriceFullMeta(branchId) {
  const url = `${SHUFERSAL_BASE}FileObject/UpdateCategory?catID=2&storeId=${branchId}&sort=Time&sortdir=DESC`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PriceBot/1.0)' }
  });
  if (!res.ok) return null;
  const html = await res.text();
  // חסימת Cloudflare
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

// הורדה + פענוח XML → מערך מינימלי {b, p, n, u}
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
    // ניקוי buffer אם הוא גדול מאוד ואין Item פתוח
    if (buffer.length > 400000 && buffer.indexOf('<Item>') === -1) buffer = '';
  }
  parseBuffer(buffer + decoder.decode());
  return items;
}

async function getCursor(base44) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key: 'dailyPriceSync_cursor' });
  if (!rows.length) return 0;
  return parseInt(rows[0].value || '0', 10) || 0;
}

async function saveCursor(base44, index) {
  const rows = await base44.asServiceRole.entities.SystemSetting.filter({ key: 'dailyPriceSync_cursor' });
  if (rows.length) {
    await base44.asServiceRole.entities.SystemSetting.update(rows[0].id, { value: String(index) });
  } else {
    await base44.asServiceRole.entities.SystemSetting.create({ key: 'dailyPriceSync_cursor', value: String(index) });
  }
}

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
    // טען את כל הסניפים הפעילים
    const allBranches = await withRetry(() =>
      base44.asServiceRole.entities.GroceryBranch.filter(
        { chain_id: CHAIN_ID, is_active: true },
        'branch_id',
        1000
      )
    );
    const total = allBranches.length;

    // קרא cursor
    let cursor = await getCursor(base44);
    if (cursor >= total) cursor = 0; // סיים מחזור קודם

    const isNewCycle = cursor === 0;
    console.log(`🚀 dailyPriceSync | ${total} סניפים | מתחיל מסניף #${cursor} | ${isNewCycle ? '🔄 סיבוב חדש' : '▶ המשך'}`);

    const summary = {
      success: 0,
      skipped: 0,
      no_file: 0,
      blocked: 0,
      failed: 0,
      total_items: 0,
      branches_processed: 0,
      errors: []
    };

    let i = cursor;
    let lastSavedCursor = cursor;

    while (i < total) {
      // בדוק timeout
      if (Date.now() - startTime > MAX_RUNTIME_MS) {
        console.log(`⏰ עצרנו בסניף ${i}/${total} (timeout)`);
        break;
      }

      const branch = allBranches[i];
      const branchId = String(branch.branch_id);

      try {
        // שלב 1: metadata
        const fileInfo = await fetchPriceFullMeta(branchId);

        if (!fileInfo) {
          // בדוק אם זה חסימה או סתם אין קובץ
          summary.no_file++;
          i++;
          await sleep(SLEEP_BETWEEN_BRANCHES);
          continue;
        }

        // בדוק אם כבר סנכרנו את הקובץ הזה
        if (branch.last_full_sync_file && branch.last_full_sync_file === fileInfo.fileName) {
          summary.skipped++;
          i++;
          await sleep(100);
          continue;
        }

        // שלב 2: הורדה + פענוח
        const items = await downloadAndParse(fileInfo.url);
        if (!items.length) {
          summary.failed++;
          summary.errors.push({ branch_id: branchId, error: 'empty_parse' });
          i++;
          await sleep(SLEEP_BETWEEN_BRANCHES);
          continue;
        }

        // שלב 3: שמירה כ-JSON בסניף
        const now = new Date().toISOString();
        await withRetry(() =>
          base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
            prices_data: JSON.stringify(items),
            prices_data_updated_at: now,
            last_price_update: now,
            last_price_file: fileInfo.fileName,
            price_file_count: items.length,
            last_full_sync: now,
            last_full_sync_file: fileInfo.fileName,
            product_count: items.length,
          })
        );

        summary.success++;
        summary.total_items += items.length;
        const elapsed = Math.round((Date.now() - startTime) / 1000);
        console.log(`✅ [${branchId}] ${items.length} פריטים | ${elapsed}s`);

      } catch (err) {
        summary.failed++;
        summary.errors.push({ branch_id: branchId, error: err.message });
        console.log(`✗ [${branchId}] ${err.message}`);
      }

      i++;
      summary.branches_processed++;

      // שמור cursor כל 5 סניפים
      if (i - lastSavedCursor >= 5) {
        await saveCursor(base44, i);
        lastSavedCursor = i;
      }

      await sleep(SLEEP_BETWEEN_BRANCHES);
    }

    // שמור cursor אחרון
    const cycleComplete = i >= total;
    await saveCursor(base44, cycleComplete ? 0 : i);

    const elapsed = Math.round((Date.now() - startTime) / 1000);
    const result = {
      done: true,
      elapsed_s: elapsed,
      cursor_was: cursor,
      cursor_now: cycleComplete ? 0 : i,
      cycle_complete: cycleComplete,
      total_branches: total,
      ...summary,
    };

    console.log(`🏁 ${cycleComplete ? '✅ סיבוב הושלם!' : `⏸ עצר ב-${i}/${total}`} | ✅${summary.success} ⏭${summary.skipped} ✗${summary.failed} | ${elapsed}s`);
    return Response.json(result);

  } catch (error) {
    console.error('Fatal:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});