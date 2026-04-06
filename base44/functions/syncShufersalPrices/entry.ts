/**
 * syncShufersalPrices - מוריד ומעבד קבצי מחירים של סניף מסוים בשופרסל
 * תומך ב-delta (שינויים) ו-full (מלא)
 * payload: { branch_id, sync_type: 'delta'|'full' }
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const SHUFERSAL_URL = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';

// פרסור תאריך בפורמט של שופרסל: M/D/YYYY H:MM:SS AM/PM
function parseShufersalDate(dateStr) {
  if (!dateStr) return null;
  try {
    return new Date(dateStr).toISOString();
  } catch {
    return null;
  }
}

// שליפת קישורי הקבצים מהעמוד עבור סניף
async function fetchBranchFiles(branchId, wantFull) {
  const url = `${SHUFERSAL_URL}?StoreId=${branchId}&sortdir=DESC&sort=Time`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PriceChecker/1.0)' }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for branch ${branchId}`);

  const html = await res.text();

  // חיפוש שורות בטבלה עם קישורי הורדה
  const files = { price: null, pricefull: null, promo: null, promofull: null };
  
  // RegExp לחיפוש שורות טבלה
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let rowMatch;

  while ((rowMatch = rowRegex.exec(html)) !== null) {
    const row = rowMatch[1];

    // בדיקה שיש קישור להורדה
    const linkMatch = row.match(/href="([^"]*FileObject[^"]*)"/i);
    if (!linkMatch) continue;

    let downloadUrl = linkMatch[1];
    if (!downloadUrl.startsWith('http')) {
      downloadUrl = `${SHUFERSAL_URL}${downloadUrl.replace(/^\//, '')}`;
    }

    // חיפוש זמן עדכון
    const timeMatch = row.match(/(\d{1,2}\/\d{1,2}\/\d{4}\s+\d{1,2}:\d{2}:\d{2}\s*[AP]M)/i);
    const updateTime = timeMatch ? timeMatch[1] : null;

    // זיהוי סוג הקובץ לפי שם הקובץ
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

  return files;
}

// הורדת קובץ GZ ופרסור XML
async function downloadAndParseGz(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PriceChecker/1.0)' }
  });
  if (!res.ok) throw new Error(`Download failed: ${res.status} for ${url}`);

  const buffer = await res.arrayBuffer();

  // פרסור GZ באמצעות DecompressionStream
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

  const totalLength = chunks.reduce((sum, c) => sum + c.length, 0);
  const combined = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.length;
  }

  return new TextDecoder('utf-8').decode(combined);
}

// פרסור XML של מחירים (פורמט שופרסל)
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
    const name = get('ItemName');

    if (!barcode || !price) continue;

    items.push({
      barcode,
      price,
      product_name: name,
      manufacturer: get('ManufacturerName'),
      unit_qty: get('Quantity') || get('UnitQty'),
      unit_of_measure: get('UnitOfMeasure'),
      unit_price: parseFloat(get('UnitOfMeasurePrice') || '0') || null,
      price_update_date: get('PriceUpdateDate')
    });
  }

  return items;
}

// פרסור XML של מבצעים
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

    // חיפוש ברקודים בתוך המבצע
    const itemsRegex = /<Item>([\s\S]*?)<\/Item>/gi;
    let itemMatch;
    const promotionItems = [];

    while ((itemMatch = itemsRegex.exec(promo)) !== null) {
      const itemContent = itemMatch[1];
      const getItem = (tag) => {
        const m = itemContent.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
        return m ? m[1].trim() : null;
      };
      const barcode = getItem('ItemCode') || getItem('Barcode');
      if (barcode) promotionItems.push(barcode);
    }

    promos.push({
      promotion_id: get('PromotionId'),
      description: get('PromotionDescription'),
      start_date: get('PromotionStartDate'),
      end_date: get('PromotionEndDate'),
      discounted_price: parseFloat(get('DiscountedPrice') || '0') || null,
      items: promotionItems
    });
  }

  return promos;
}

Deno.serve(async (req) => {
  let logId = null;
  const base44 = createClientFromRequest(req);

  try {
    // auth - מאדמין או אוטומציה
    try {
      const user = await base44.auth.me();
      if (user?.role !== 'admin') {
        return Response.json({ error: 'Forbidden' }, { status: 403 });
      }
    } catch { /* אוטומציה */ }

    const payload = await req.json().catch(() => ({}));
    const { branch_id, sync_type = 'delta' } = payload;

    if (!branch_id) {
      return Response.json({ error: 'branch_id is required' }, { status: 400 });
    }

    // שליפת סניף
    const branches = await base44.asServiceRole.entities.GroceryBranch.filter({
      branch_id: String(branch_id),
      chain_id: CHAIN_ID
    });

    if (branches.length === 0) {
      return Response.json({ error: `Branch ${branch_id} not found` }, { status: 404 });
    }

    const branch = branches[0];
    const subChain = branch.sub_chain || 'שופרסל';

    // יצירת לוג
    const logRecord = await base44.asServiceRole.entities.GrocerySyncLog.create({
      chain_id: CHAIN_ID,
      branch_id: String(branch_id),
      sync_type,
      file_type: sync_type === 'full' ? 'pricefull' : 'price',
      status: 'in_progress',
      started_at: new Date().toISOString()
    });
    logId = logRecord.id;

    // שליפת קישורי הקבצים
    const files = await fetchBranchFiles(branch_id, sync_type === 'full');

    const priceFileKey = sync_type === 'full' ? 'pricefull' : 'price';
    const promoFileKey = sync_type === 'full' ? 'promofull' : 'promo';

    let totalProcessed = 0;

    // עיבוד קובץ מחירים
    if (files[priceFileKey]?.url) {
      const fileInfo = files[priceFileKey];

      // בדיקה אם הקובץ חדש יותר מהעדכון האחרון
      const lastUpdate = branch.last_price_update;
      const newUpdateTime = parseShufersalDate(fileInfo.updateTime);

      if (lastUpdate && newUpdateTime && new Date(newUpdateTime) <= new Date(lastUpdate) && sync_type === 'delta') {
        console.log(`Branch ${branch_id}: price file not updated, skipping`);
      } else {
        console.log(`Downloading price file for branch ${branch_id}...`);
        const xmlText = await downloadAndParseGz(fileInfo.url);
        const priceItems = parsePriceXml(xmlText);
        console.log(`Parsed ${priceItems.length} price items`);

        // שמירה במסד הנתונים - upsert לפי ברקוד + סניף
        const batchSize = 50;
        for (let i = 0; i < priceItems.length; i += batchSize) {
          const batch = priceItems.slice(i, i + batchSize);
          for (const item of batch) {
            // שמירת מוצר (אם לא קיים)
            const existingProduct = await base44.asServiceRole.entities.GroceryProduct.filter({ barcode: item.barcode });
            if (existingProduct.length === 0) {
              await base44.asServiceRole.entities.GroceryProduct.create({
                barcode: item.barcode,
                name: item.product_name || 'לא ידוע',
                manufacturer: item.manufacturer,
                unit_qty: item.unit_qty,
                unit_of_measure: item.unit_of_measure
              });
            }

            // שמירת/עדכון מחיר
            const existingPrice = await base44.asServiceRole.entities.GroceryPrice.filter({
              barcode: item.barcode,
              branch_id: String(branch_id)
            });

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

            if (existingPrice.length === 0) {
              await base44.asServiceRole.entities.GroceryPrice.create(priceData);
            } else {
              await base44.asServiceRole.entities.GroceryPrice.update(existingPrice[0].id, priceData);
            }
          }
          totalProcessed += batch.length;
        }

        // עדכון זמן עדכון אחרון של סניף
        await base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
          last_price_update: newUpdateTime || new Date().toISOString(),
          ...(sync_type === 'full' ? { last_full_sync: new Date().toISOString() } : {})
        });
      }
    }

    // עיבוד קובץ מבצעים
    if (files[promoFileKey]?.url) {
      const fileInfo = files[promoFileKey];
      const newUpdateTime = parseShufersalDate(fileInfo.updateTime);
      const lastPromoUpdate = branch.last_promo_update;

      if (lastPromoUpdate && newUpdateTime && new Date(newUpdateTime) <= new Date(lastPromoUpdate) && sync_type === 'delta') {
        console.log(`Branch ${branch_id}: promo file not updated, skipping`);
      } else {
        console.log(`Downloading promo file for branch ${branch_id}...`);
        const xmlText = await downloadAndParseGz(fileInfo.url);
        const promos = parsePromoXml(xmlText);
        console.log(`Parsed ${promos.length} promos`);

        // עדכון מבצעים על גבי המחירים הקיימים
        for (const promo of promos) {
          if (!promo.items?.length) continue;

          for (const barcode of promo.items) {
            const existingPrice = await base44.asServiceRole.entities.GroceryPrice.filter({
              barcode,
              branch_id: String(branch_id)
            });

            if (existingPrice.length > 0) {
              await base44.asServiceRole.entities.GroceryPrice.update(existingPrice[0].id, {
                is_on_sale: true,
                sale_price: promo.discounted_price,
                sale_description: promo.description,
                sale_end_date: promo.end_date
              });
            }
          }
        }

        await base44.asServiceRole.entities.GroceryBranch.update(branch.id, {
          last_promo_update: newUpdateTime || new Date().toISOString()
        });
      }
    }

    // עדכון לוג
    if (logId) {
      await base44.asServiceRole.entities.GrocerySyncLog.update(logId, {
        status: 'success',
        records_processed: totalProcessed,
        completed_at: new Date().toISOString()
      });
    }

    return Response.json({
      success: true,
      branch_id,
      sync_type,
      records_processed: totalProcessed
    });

  } catch (error) {
    console.error('syncShufersalPrices error:', error.message);
    if (logId) {
      const base44Err = createClientFromRequest(req);
      await base44Err.asServiceRole.entities.GrocerySyncLog.update(logId, {
        status: 'error',
        error_message: error.message,
        completed_at: new Date().toISOString()
      }).catch(() => {});
    }
    return Response.json({ error: error.message }, { status: 500 });
  }
});