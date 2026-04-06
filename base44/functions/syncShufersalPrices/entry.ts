/**
 * syncShufersalPrices
 * payload: { branch_id: string, sync_type?: 'price'|'pricefull' }
 *
 * מסנכרן מחירי סניף שופרסל.
 * מבצע upsert: מוצא קבצים לפי storeId מהאתר, מוריד, מפרסר ושומר.
 * בריצה ראשונה — רק bulkCreate.
 * בריצות עתידיות — רק שורות שהמחיר שלהן השתנה.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const SHUFERSAL_BASE = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const BATCH_SIZE = 500;   // bulkCreate תומך ב-500
const SLEEP_MS = 1500;    // בין batches

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function withRetry(fn, retries = 4, baseDelay = 3000) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || String(err).includes('429');
      if (isRL && i < retries - 1) {
        const d = baseDelay * Math.pow(2, i);
        console.log(`Rate limit — retry ${i + 1} in ${d}ms`);
        await sleep(d);
      } else throw err;
    }
  }
}

async function fetchLatestFilesForBranch(branchId) {
  const url = `${SHUFERSAL_BASE}FileObject/UpdateCategory?catID=2&storeId=${branchId}&sort=Time&sortdir=DESC`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PriceBot/1.0)' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching file list`);

  const html = await res.text();
  const results = { price: null, pricefull: null };
  const linkRegex = /href="(https?:\/\/[^"]+\.gz[^"]*)"/gi;
  let m;
  while ((m = linkRegex.exec(html)) !== null) {
    const url2 = m[1].replace(/&amp;/g, '&');
    const fnMatch = url2.match(/\/([^/?]+\.gz)/i);
    if (!fnMatch) continue;
    const fn = fnMatch[1];
    const fnl = fn.toLowerCase();
    if (fnl.includes('pricefull') && !results.pricefull) results.pricefull = { url: url2, fileName: fn };
    else if (fnl.startsWith('price') && !fnl.includes('pricefull') && !results.price) results.price = { url: url2, fileName: fn };
    if (results.price && results.pricefull) break;
  }
  return results;
}

async function downloadAndDecompress(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PriceBot/1.0)' } });
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  const buffer = await res.arrayBuffer();
  const ds = new DecompressionStream('gzip');
  const writer = ds.writable.getWriter();
  const reader = ds.readable.getReader();
  writer.write(new Uint8Array(buffer));
  writer.close();
  const chunks = [];
  while (true) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); }
  const combined = new Uint8Array(chunks.reduce((s, c) => s + c.length, 0));
  let off = 0; for (const c of chunks) { combined.set(c, off); off += c.length; }
  return new TextDecoder('utf-8').decode(combined);
}

function parsePriceXml(xml) {
  const items = [];
  const re = /<Item>([\s\S]*?)<\/Item>/gi;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const b = m[1];
    const get = (tag) => { const x = b.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i')); return x ? x[1].trim() : null; };
    const barcode = get('ItemCode') || get('Barcode');
    const price = parseFloat(get('ItemPrice') || '0');
    if (!barcode || !price) continue;
    items.push({
      barcode, price,
      name: get('ItemName'),
      manufacturer: get('ManufacturerName'),
      unit_qty: get('Quantity') || get('UnitQty'),
      unit_of_measure: get('UnitOfMeasure'),
      unit_price: parseFloat(get('UnitOfMeasurePrice') || '0') || null,
    });
  }
  return items;
}

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);
  let logId = null;

  try {
    try {
      const user = await base44.auth.me();
      // מאפשר: אדמין, אוטומציה (no user), וקריאה פנימית מ-service role
      if (user && user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    } catch {
      // no user = automation or internal call — allowed
    }

    const { branch_id, sync_type = 'pricefull' } = await req.json().catch(() => ({}));
    if (!branch_id) return Response.json({ error: 'branch_id is required' }, { status: 400 });

    const branches = await withRetry(() =>
      base44.asServiceRole.entities.GroceryBranch.filter({ branch_id: String(branch_id), chain_id: CHAIN_ID })
    );
    if (!branches.length) return Response.json({ error: `Branch ${branch_id} not found` }, { status: 404 });
    const branch = branches[0];

    const log = await withRetry(() => base44.asServiceRole.entities.GrocerySyncLog.create({
      chain_id: CHAIN_ID, branch_id: String(branch_id),
      sync_type, file_type: sync_type,
      status: 'in_progress', started_at: new Date().toISOString()
    }));
    logId = log.id;

    const files = await fetchLatestFilesForBranch(branch_id);
    const fileInfo = files[sync_type] || files.pricefull || files.price;

    if (!fileInfo) {
      await withRetry(() => base44.asServiceRole.entities.GrocerySyncLog.update(logId, {
        status: 'skipped', error_message: `No file found for branch ${branch_id}`,
        completed_at: new Date().toISOString()
      }));
      return Response.json({ success: false, reason: 'no_file', branch_id });
    }

    // בדיקה אם הקובץ כבר עובד
    const lastFile = sync_type === 'pricefull' ? branch.last_full_sync_file : branch.last_price_file;
    if (lastFile && lastFile === fileInfo.fileName) {
      await withRetry(() => base44.asServiceRole.entities.GrocerySyncLog.update(logId, {
        status: 'skipped', error_message: 'File already synced', completed_at: new Date().toISOString()
      }));
      return Response.json({ success: true, reason: 'already_synced', branch_id, file: fileInfo.fileName });
    }

    console.log(`Branch ${branch_id}: downloading ${fileInfo.fileName}`);
    const xmlText = await downloadAndDecompress(fileInfo.url);
    const items = parsePriceXml(xmlText);
    console.log(`Parsed ${items.length} items`);
    if (!items.length) throw new Error('No items parsed');

    // שליפת מחירים קיימים לסניף (לzיהוי מה לעדכן)
    const existing = await withRetry(() =>
      base44.asServiceRole.entities.GroceryPrice.filter(
        { branch_id: String(branch_id), chain_id: CHAIN_ID }, null, 10000
      )
    );
    console.log(`Existing prices: ${existing.length}`);

    const existingMap = {}; // barcode → { id, price }
    for (const p of existing) existingMap[p.barcode] = { id: p.id, price: p.price };

    const now = new Date().toISOString();
    const subChain = branch.sub_chain || 'שופרסל';
    const toCreate = [];
    const toUpdate = []; // רק אם המחיר השתנה

    for (const item of items) {
      const ex = existingMap[item.barcode];
      const record = {
        barcode: item.barcode,
        branch_id: String(branch_id),
        chain_id: CHAIN_ID,
        sub_chain: subChain,
        product_name: item.name,
        price: item.price,
        unit_price: item.unit_price,
        price_update_date: now,
      };
      if (!ex) {
        toCreate.push(record);
      } else if (ex.price !== item.price) {
        toUpdate.push({ id: ex.id, data: record });
      }
    }

    console.log(`To create: ${toCreate.length}, to update (price changed): ${toUpdate.length}`);

    // bulkCreate לחדשים
    for (let i = 0; i < toCreate.length; i += BATCH_SIZE) {
      await withRetry(() =>
        base44.asServiceRole.entities.GroceryPrice.bulkCreate(toCreate.slice(i, i + BATCH_SIZE))
      );
      console.log(`Created batch ${Math.ceil((i + 1) / BATCH_SIZE)}/${Math.ceil(toCreate.length / BATCH_SIZE)}`);
      if (i + BATCH_SIZE < toCreate.length) await sleep(SLEEP_MS);
    }

    // עדכון של רשומות ששינו מחיר
    for (let i = 0; i < toUpdate.length; i += BATCH_SIZE) {
      await withRetry(() =>
        Promise.all(toUpdate.slice(i, i + BATCH_SIZE).map(({ id, data }) =>
          base44.asServiceRole.entities.GroceryPrice.update(id, data)
        ))
      );
      if (i + BATCH_SIZE < toUpdate.length) await sleep(SLEEP_MS);
    }

    // עדכון הסניף
    const branchUpdate = { last_price_update: now, last_price_file: fileInfo.fileName };
    if (sync_type === 'pricefull') { branchUpdate.last_full_sync = now; branchUpdate.last_full_sync_file = fileInfo.fileName; }
    await withRetry(() => base44.asServiceRole.entities.GroceryBranch.update(branch.id, branchUpdate));

    const total = toCreate.length + toUpdate.length;
    await withRetry(() => base44.asServiceRole.entities.GrocerySyncLog.update(logId, {
      status: 'success', records_processed: total, completed_at: new Date().toISOString()
    }));

    return Response.json({ success: true, branch_id, file: fileInfo.fileName, created: toCreate.length, updated: toUpdate.length });

  } catch (error) {
    console.error('Error:', error.message);
    if (logId) await withRetry(() => base44.asServiceRole.entities.GrocerySyncLog.update(logId, {
      status: 'error', error_message: error.message, completed_at: new Date().toISOString()
    })).catch(() => {});
    return Response.json({ error: error.message }, { status: 500 });
  }
});