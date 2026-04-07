/**
 * syncShufersalPromos
 * מסנכרן מבצעים (PromoFull) עבור סניפים שכבר סונכרנו (יש להם last_full_sync).
 * payload: { limit?: number, branch_id?: string }
 */
import { createClientFromRequest } from 'npm:@base44/sdk@latest';

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const BATCH_SIZE = 500;
const SLEEP_MS = 1500;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function withRetry(fn, retries = 3, base = 3000) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); } catch (err) {
      if (i < retries - 1) await sleep(base * Math.pow(2, i));
      else throw err;
    }
  }
}

async function fetchPromoFileForBranch(branchId) {
  const url = `${SHUFERSAL_BASE}FileObject/UpdateCategory?catID=3&storeId=${branchId}&sort=Time&sortdir=DESC`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();

  const re = /href="(https?:\/\/[^"]+\.gz[^"]*)"/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const u = m[1].replace(/&amp;/g, '&');
    const fn = (u.match(/\/([^/?]+\.gz)/i) || [])[1];
    if (!fn) continue;
    if (fn.toLowerCase().includes('promofull')) return { url: u, fileName: fn };
  }
  // fallback: any promo file
  const re2 = /href="(https?:\/\/[^"]+\.gz[^"]*)"/gi;
  let m2;
  const html2 = html;
  while ((m2 = re2.exec(html2)) !== null) {
    const u = m2[1].replace(/&amp;/g, '&');
    const fn = (u.match(/\/([^/?]+\.gz)/i) || [])[1];
    if (fn && fn.toLowerCase().includes('promo')) return { url: u, fileName: fn };
  }
  return null;
}

async function downloadAndDecompress(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  const buf = await res.arrayBuffer();
  const ds = new DecompressionStream('gzip');
  const w = ds.writable.getWriter();
  const r = ds.readable.getReader();
  w.write(new Uint8Array(buf)); w.close();
  const chunks = [];
  while (true) { const { done, value } = await r.read(); if (done) break; chunks.push(value); }
  const out = new Uint8Array(chunks.reduce((s, c) => s + c.length, 0));
  let off = 0; for (const c of chunks) { out.set(c, off); off += c.length; }
  return new TextDecoder('utf-8').decode(out);
}

function parsePromoXml(xml, branchId) {
  const promos = [];
  const today = new Date().toISOString().split('T')[0];

  // פורמט שופרסל: <Promotion>...</Promotion>
  const promoRe = /<Promotion>([\s\S]*?)<\/Promotion>/gi;
  let m;
  while ((m = promoRe.exec(xml)) !== null) {
    const b = m[1];
    const get = (t) => { const x = b.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)<\\/${t}>`, 'i')); return x ? x[1].trim() : null; };

    const promoId = get('PromotionId');
    if (!promoId) continue;

    const endDate = get('PromotionEndDate');
    // דלג על מבצעים שפגו
    if (endDate && endDate.substring(0, 10) < today) continue;

    // ברקודים מ-<PromotionItems>
    const itemsMatch = b.match(/<PromotionItems[^>]*>([\s\S]*?)<\/PromotionItems>/i);
    const barcodes = [];
    if (itemsMatch) {
      const itemRe = /<Item>([\s\S]*?)<\/Item>/gi;
      let im;
      while ((im = itemRe.exec(itemsMatch[1])) !== null) {
        const getI = (t) => { const x = im[1].match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)<\\/${t}>`, 'i')); return x ? x[1].trim() : null; };
        const bc = getI('ItemCode');
        if (bc) barcodes.push(bc);
      }
    }

    if (barcodes.length === 0) continue; // אין מוצרים — דלג

    const basePromo = {
      branch_id: String(branchId),
      chain_id: CHAIN_ID,
      description: get('PromotionDescription') || '',
      promo_price: parseFloat(get('DiscountedPrice') || '0') || null,
      min_qty: Math.round(parseFloat(get('MinQty') || '1')) || 1,
      discount_rate: parseFloat(get('DiscountRate') || '0') || null,
      start_date: get('PromotionStartDate') || null,
      end_date: endDate || null,
      is_active: true,
    };

    for (const bc of barcodes) {
      promos.push({ ...basePromo, promo_id: `${promoId}_${branchId}_${bc}`, barcode: bc });
    }
  }
  return promos;
}

async function syncBranchPromos(base44, branch) {
  const branchId = branch.branch_id;

  const fileInfo = await fetchPromoFileForBranch(branchId);
  if (!fileInfo) return { status: 'no_file' };

  if (branch.last_promo_update && branch.last_price_file === fileInfo.fileName) {
    return { status: 'skipped' };
  }

  const xml = await downloadAndDecompress(fileInfo.url);
  const promos = parsePromoXml(xml, branchId);
  if (!promos.length) return { status: 'empty' };

  // מחיקת מבצעים ישנים לסניף זה
  const existing = await withRetry(() =>
    base44.asServiceRole.entities.GroceryPromo.filter({ branch_id: String(branchId) }, null, 5000)
  );
  for (let i = 0; i < existing.length; i += BATCH_SIZE) {
    await Promise.all(existing.slice(i, i + BATCH_SIZE).map(p =>
      base44.asServiceRole.entities.GroceryPromo.delete(p.id)
    ));
    if (i + BATCH_SIZE < existing.length) await sleep(SLEEP_MS);
  }

  // הוספת מבצעים חדשים
  // הוסף sub_chain מסניף
  const promosWithChain = promos.map(p => ({ ...p, sub_chain: branch.sub_chain || 'שופרסל' }));

  for (let i = 0; i < promosWithChain.length; i += BATCH_SIZE) {
    await withRetry(() =>
      base44.asServiceRole.entities.GroceryPromo.bulkCreate(promosWithChain.slice(i, i + BATCH_SIZE))
    );
    if (i + BATCH_SIZE < promosWithChain.length) await sleep(SLEEP_MS);
  }

  // עדכון תאריך סנכרון מבצעים בסניף
  await withRetry(() =>
    base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
      last_promo_update: new Date().toISOString()
    })
  );

  return { status: 'ok', created: promosWithChain.length };
}

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);

  try {
    try {
      const user = await base44.auth.me();
      if (user && user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    } catch { /* אוטומציה */ }

    const { limit = 200, branch_id } = await req.json().catch(() => ({}));

    // רק סניפים שכבר סונכרנו (יש להם last_full_sync)
    let branches;
    if (branch_id) {
      branches = await withRetry(() =>
        base44.asServiceRole.entities.GroceryBranch.filter({ branch_id: String(branch_id), chain_id: CHAIN_ID })
      );
    } else {
      const all = await withRetry(() =>
        base44.asServiceRole.entities.GroceryBranch.filter({ chain_id: CHAIN_ID, is_active: true }, 'branch_id', limit)
      );
      // רק כאלה שכבר עברו סנכרון מחירים מלא
      branches = all.filter(b => !!b.last_full_sync);
    }

    console.log(`Syncing promos for ${branches.length} branches (already price-synced)`);

    const summary = { success: 0, skipped: 0, no_file: 0, empty: 0, failed: 0, errors: [] };

    for (let i = 0; i < branches.length; i++) {
      const branch = branches[i];
      console.log(`[${i + 1}/${branches.length}] Branch ${branch.branch_id} - ${branch.name}`);
      try {
        const result = await syncBranchPromos(base44, branch);
        if (result.status === 'ok') { summary.success++; console.log(`  ✓ created=${result.created}`); }
        else if (result.status === 'skipped') { summary.skipped++; console.log(`  → skipped`); }
        else if (result.status === 'no_file') { summary.no_file++; console.log(`  → no file`); }
        else { summary.empty++; console.log(`  → empty`); }
      } catch (err) {
        summary.failed++;
        summary.errors.push({ branch_id: branch.branch_id, error: err.message });
        console.error(`  ✗ ${err.message}`);
      }
      if (i < branches.length - 1) await sleep(2000);
    }

    console.log(`Done: ${JSON.stringify(summary)}`);
    return Response.json({ success: true, total: branches.length, ...summary });

  } catch (error) {
    console.error('Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});