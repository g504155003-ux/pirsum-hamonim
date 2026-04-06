/**
 * syncShufersalPrices - מוריד ומעבד קבצי מחירים של סניף מסוים בשופרסל
 * payload: { branch_id, sync_type: 'delta'|'full' }
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const SHUFERSAL_URL = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const BATCH_SIZE = 50;
const SLEEP_MS = 800;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function parseShufersalDate(dateStr) {
  if (!dateStr) return null;
  try { return new Date(dateStr).toISOString(); } catch { return null; }
}

async function fetchBranchFiles(branchId) {
  // catID=2=Prices, catID=3=Promos — נשלוף שניהם
  const files = { price: null, pricefull: null, promo: null, promofull: null };

  for (const catID of [2, 3]) {
    const url = `${SHUFERSAL_URL}FileObject/UpdateCategory?catID=${catID}&storeId=${branchId}&sort=Time&sortdir=DESC`;
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PriceChecker/1.0)' } });
    if (!res.ok) { console.log(`HTTP ${res.status} for catID=${catID}`); continue; }
    const html = await res.text();

    // כל שורת טבלה
    const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let rowMatch;
    while ((rowMatch = rowRegex.exec(html)) !== null) {
      const row = rowMatch[1];
      // הקישור להורדה הוא ל-blob.core.windows.net
      const linkMatch = row.match(/href="(https?:\/\/[^"]+\.gz[^"]*)"/i);
      if (!linkMatch) continue;

      const downloadUrl = linkMatch[1].replace(/&amp;/g, '&');
      const timeMatch = row.match(/(\d{1,2}\/\d{1,2}\/\d{4}\s+\d{1,2}:\d{2}:\d{2}\s*[AP]M)/i);
      const updateTime = timeMatch ? timeMatch[1] : null;

      const urlLower = downloadUrl.toLowerCase();
      let fileType = null;
      if (urlLower.includes('promofull')) fileType = 'promofull';
      else if (urlLower.includes('pricefull')) fileType = 'pricefull';
      else if (urlLower.includes('promo')) fileType = 'promo';
      else if (urlLower.includes('price')) fileType = 'price';

      if (fileType && !files[fileType]) {
        files[fileType] = { url: downloadUrl, updateTime };
      }
    }
  }

  return files;
}

async function downloadAndParseGz(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PriceChecker/1.0)' } });
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);

  const buffer = await res.arrayBuffer();
  const ds = new DecompressionStream('gzip');
  const writer = ds.writable.getWriter();
  const reader = ds.readable.getReader();

  writer.write(new Uint8Array(buffer));
  writer.close();

  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }

  const combined = new Uint8Array(chunks.reduce((s, c) => s + c.length, 0));
  let offset = 0;
  for (const chunk of chunks) { combined.set(chunk, offset); offset += chunk.length; }

  return new TextDecoder('utf-8').decode(combined);
}

function parsePriceXml(xmlText) {
  const items = [];
  const itemRegex = /<Item>([\s\S]*?)<\/Item>/gi;
  let match;

  while ((match = itemRegex.exec(xmlText)) !== null) {
    const item = match[1];
    const get = (tag) => {
      const m = item.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      return m ? m[1].trim() : null;
    };

    const barcode = get('ItemCode') || get('Barcode');
    const price = parseFloat(get('ItemPrice') || '0');
    if (!barcode || !price) continue;

    items.push({
      barcode,
      price,
      product_name: get('ItemName'),
      manufacturer: get('ManufacturerName'),
      unit_qty: get('Quantity') || get('UnitQty'),
      unit_of_measure: get('UnitOfMeasure'),
      unit_price: parseFloat(get('UnitOfMeasurePrice') || '0') || null,
    });
  }

  return items;
}

function parsePromoXml(xmlText) {
  const promos = [];
  const promoRegex = /<Promotion>([\s\S]*?)<\/Promotion>/gi;
  let match;

  while ((match = promoRegex.exec(xmlText)) !== null) {
    const promo = match[1];
    const get = (tag) => {
      const m = promo.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      return m ? m[1].trim() : null;
    };

    const items = [];
    const itemsRegex = /<Item>([\s\S]*?)<\/Item>/gi;
    let itemMatch;
    while ((itemMatch = itemsRegex.exec(promo)) !== null) {
      const ic = itemMatch[1];
      const getI = (tag) => { const m = ic.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i')); return m ? m[1].trim() : null; };
      const barcode = getI('ItemCode') || getI('Barcode');
      if (barcode) items.push(barcode);
    }

    promos.push({
      description: get('PromotionDescription'),
      end_date: get('PromotionEndDate'),
      discounted_price: parseFloat(get('DiscountedPrice') || '0') || null,
      items
    });
  }

  return promos;
}

Deno.serve(async (req) => {
  let logId = null;
  const base44 = createClientFromRequest(req);

  try {
    try {
      const user = await base44.auth.me();
      if (user?.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    } catch { /* אוטומציה */ }

    const payload = await req.json().catch(() => ({}));
    const { branch_id, sync_type = 'delta' } = payload;

    if (!branch_id) return Response.json({ error: 'branch_id is required' }, { status: 400 });

    // שליפת סניף
    const branches = await base44.asServiceRole.entities.GroceryBranch.filter({ branch_id: String(branch_id), chain_id: CHAIN_ID });
    if (branches.length === 0) return Response.json({ error: `Branch ${branch_id} not found` }, { status: 404 });

    const branch = branches[0];
    const subChain = branch.sub_chain || 'שופרסל';

    // לוג
    const logRecord = await base44.asServiceRole.entities.GrocerySyncLog.create({
      chain_id: CHAIN_ID,
      branch_id: String(branch_id),
      sync_type,
      file_type: sync_type === 'full' ? 'pricefull' : 'price',
      status: 'in_progress',
      started_at: new Date().toISOString()
    });
    logId = logRecord.id;

    const files = await fetchBranchFiles(branch_id);
    const priceFileKey = sync_type === 'full' ? 'pricefull' : 'price';
    let totalProcessed = 0;

    // --- עיבוד מחירים ---
    console.log('Files found:', JSON.stringify({ price: files.price?.url, pricefull: files.pricefull?.url }));
    console.log('priceFileKey:', priceFileKey);

    if (files[priceFileKey]?.url) {
      const fileInfo = files[priceFileKey];
      const newUpdateTime = parseShufersalDate(fileInfo.updateTime);

      console.log(`Downloading price file for branch ${branch_id}... URL: ${fileInfo.url}`);
      const xmlText = await downloadAndParseGz(fileInfo.url);
      console.log(`XML length: ${xmlText.length} chars, first 300: ${xmlText.substring(0, 300)}`);
      const priceItems = parsePriceXml(xmlText);
      console.log(`Parsed ${priceItems.length} price items`);

      // טוען את כל המחירים הקיימים לסניף זה בבקשה אחת
      const existingPrices = await base44.asServiceRole.entities.GroceryPrice.filter(
        { branch_id: String(branch_id) }, null, 5000
      );
      const priceMap = {};
      for (const p of existingPrices) priceMap[p.barcode] = p;

      // טוען את כל המוצרים הקיימים בבקשה אחת
      const existingProducts = await base44.asServiceRole.entities.GroceryProduct.list(null, 5000);
      const productSet = new Set(existingProducts.map(p => p.barcode));

      // מפריד בין חדשים לעדכונים
      const newPrices = [];
      const updatePrices = [];
      const newProducts = [];

      for (const item of priceItems) {
        const priceData = {
          barcode: item.barcode,
          branch_id: String(branch_id),
          chain_id: CHAIN_ID,
          sub_chain: subChain,
          product_name: item.product_name,
          price: item.price,
          unit_price: item.unit_price,
          price_update_date: newUpdateTime || new Date().toISOString()
        };

        if (priceMap[item.barcode]) {
          updatePrices.push({ id: priceMap[item.barcode].id, data: priceData });
        } else {
          newPrices.push(priceData);
        }

        if (!productSet.has(item.barcode)) {
          newProducts.push({
            barcode: item.barcode,
            name: item.product_name || 'לא ידוע',
            manufacturer: item.manufacturer,
            unit_qty: item.unit_qty,
            unit_of_measure: item.unit_of_measure
          });
          productSet.add(item.barcode);
        }
      }

      // יצירת מוצרים חדשים במנות
      for (let i = 0; i < newProducts.length; i += BATCH_SIZE) {
        await base44.asServiceRole.entities.GroceryProduct.bulkCreate(newProducts.slice(i, i + BATCH_SIZE));
        if (i + BATCH_SIZE < newProducts.length) await sleep(SLEEP_MS);
      }

      // יצירת מחירים חדשים במנות
      for (let i = 0; i < newPrices.length; i += BATCH_SIZE) {
        await base44.asServiceRole.entities.GroceryPrice.bulkCreate(newPrices.slice(i, i + BATCH_SIZE));
        totalProcessed += Math.min(BATCH_SIZE, newPrices.length - i);
        if (i + BATCH_SIZE < newPrices.length) await sleep(SLEEP_MS);
      }

      // עדכון מחירים קיימים במנות (parallel בתוך כל מנה)
      for (let i = 0; i < updatePrices.length; i += BATCH_SIZE) {
        const batch = updatePrices.slice(i, i + BATCH_SIZE);
        await Promise.all(batch.map(({ id, data }) =>
          base44.asServiceRole.entities.GroceryPrice.update(id, data)
        ));
        totalProcessed += batch.length;
        if (i + BATCH_SIZE < updatePrices.length) await sleep(SLEEP_MS);
      }

      await base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
        last_price_update: newUpdateTime || new Date().toISOString(),
        ...(sync_type === 'full' ? { last_full_sync: new Date().toISOString() } : {})
      });

      console.log(`Done: ${newPrices.length} created, ${updatePrices.length} updated`);
    }

    // עדכון לוג
    if (logId) {
      await base44.asServiceRole.entities.GrocerySyncLog.update(logId, {
        status: 'success',
        records_processed: totalProcessed,
        completed_at: new Date().toISOString()
      });
    }

    return Response.json({ success: true, branch_id, sync_type, records_processed: totalProcessed });

  } catch (error) {
    console.error('syncShufersalPrices error:', error.message);
    if (logId) {
      await base44.asServiceRole.entities.GrocerySyncLog.update(logId, {
        status: 'error',
        error_message: error.message,
        completed_at: new Date().toISOString()
      }).catch(() => {});
    }
    return Response.json({ error: error.message }, { status: 500 });
  }
});