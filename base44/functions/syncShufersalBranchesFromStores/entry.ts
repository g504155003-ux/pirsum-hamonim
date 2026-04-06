/**
 * syncShufersalBranchesFromStores
 * מוריד את קובץ ה-Stores (catID=5) מאתר שופרסל ומעדכן את GroceryBranch
 * בודק לפי שם הקובץ אם יש שינוי — אם לא, לא מעדכן
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const SHUFERSAL_URL = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';
const BATCH_SIZE = 5;
const SLEEP_MS = 3500;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function detectSubChain(branchName) {
  const name = branchName || '';
  if (/יש חסד/i.test(name)) return 'יש חסד';
  if (/יש/i.test(name)) return 'יש';
  if (/דיל/i.test(name)) return 'דיל';
  if (/שלי/i.test(name)) return 'שלי';
  if (/אקספרס/i.test(name) || /express/i.test(name)) return 'אקספרס';
  if (/\bBE\b/i.test(name)) return 'BE';
  if (/יוניברס/i.test(name)) return 'יוניברס';
  if (/גוד מרקט/i.test(name)) return 'גוד מרקט';
  return 'שופרסל';
}

async function fetchLatestStoresFile() {
  const url = `${SHUFERSAL_URL}FileObject/UpdateCategory?catID=5&storeId=0&sort=Time&sortdir=DESC`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching stores list`);
  const html = await res.text();

  const linkMatch = html.match(/href="(https?:\/\/[^"]+stores[^"]+\.gz[^"]*)"/i);
  if (!linkMatch) throw new Error('Stores file link not found');

  const downloadUrl = linkMatch[1].replace(/&amp;/g, '&');
  const nameMatch = html.match(/Stores\d+-\d+-(\d+)/i);
  const fileName = nameMatch ? nameMatch[0] : downloadUrl;

  return { downloadUrl, fileName };
}

async function downloadAndParseGz(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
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

function parseStoresXml(xmlText) {
  const branches = [];
  const storeRegex = /<STORE>([\s\S]*?)<\/STORE>/gi;
  let match;

  while ((match = storeRegex.exec(xmlText)) !== null) {
    const block = match[1];
    const get = (tag) => {
      const m = block.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      return m ? m[1].trim() : null;
    };

    const branchId = get('STOREID');
    const name = get('STORENAME');
    if (!branchId || !name) continue;

    branches.push({
      branch_id: String(parseInt(branchId, 10)), // נרמול למספר ללא אפסים מובילים
      name,
      city: get('CITY') || null,
      address: get('ADDRESS') || null,
      zipcode: get('ZIPCODE') || null,
      sub_chain: get('SUBCHAINNAME') || null,
      sub_chain_id: get('SUBCHAINID') || null,
      store_type: get('STORETYPE') || null,
      bikoret_no: get('BIKORETNO') || null,
    });
  }

  return branches;
}

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);

  try {
    // אפשר להפעיל גם כאוטומציה (ללא auth) וגם ידנית כ-admin
    try {
      const user = await base44.auth.me();
      if (user && user.role !== 'admin') {
        return Response.json({ error: 'Forbidden' }, { status: 403 });
      }
    } catch { /* אוטומציה — ממשיכים */ }

    const { downloadUrl, fileName } = await fetchLatestStoresFile();
    console.log(`Latest stores file: ${fileName}`);

    // בדיקה אם כבר עיבדנו את הקובץ הזה
    const settings = await base44.asServiceRole.entities.SystemSetting.filter({ key: 'shufersal_stores_last_file' });
    const lastFile = settings.length > 0 ? settings[0].value : null;

    if (lastFile === fileName) {
      console.log(`No change detected (file: ${fileName}), skipping sync`);
      return Response.json({ success: true, skipped: true, reason: 'no_change', file: fileName });
    }

    console.log(`New file detected: ${fileName} (was: ${lastFile}), starting sync...`);

    const xmlText = await downloadAndParseGz(downloadUrl);
    const parsed = parseStoresXml(xmlText);
    console.log(`Parsed ${parsed.length} branches from XML`);

    if (parsed.length === 0) {
      return Response.json({ error: 'No branches parsed from XML' }, { status: 500 });
    }

    // בניית רשימה לכתיבה
    const allRecords = parsed.map(b => ({
      branch_id: b.branch_id,
      chain_id: CHAIN_ID,
      sub_chain_id: b.sub_chain_id,
      sub_chain: b.sub_chain,
      name: b.name,
      city: b.city,
      address: b.address,
      zipcode: b.zipcode,
      store_type: b.store_type,
      bikoret_no: b.bikoret_no,
      is_active: true,
    }));

    // שליפת סניפים קיימים — לשמור last_price_update, last_promo_update, last_full_sync
    const existingList = await base44.asServiceRole.entities.GroceryBranch.filter({ chain_id: CHAIN_ID }, null, 2000);
    const syncFieldsMap = {}; // branch_id -> { last_price_update, last_promo_update, last_full_sync, id }
    for (const b of existingList) {
      syncFieldsMap[b.branch_id] = {
        id: b.id,
        last_price_update: b.last_price_update,
        last_promo_update: b.last_promo_update,
        last_full_sync: b.last_full_sync,
      };
    }

    // מיזוג עם שדות ה-sync הקיימים
    const mergedRecords = allRecords.map(r => {
      const sync = syncFieldsMap[r.branch_id];
      return {
        ...r,
        ...(sync ? {
          last_price_update: sync.last_price_update,
          last_promo_update: sync.last_promo_update,
          last_full_sync: sync.last_full_sync,
        } : {})
      };
    });

    // מחיקת כל הסניפים הקיימים
    const idsToDelete = Object.values(syncFieldsMap).map(s => s.id);
    console.log(`Deleting ${idsToDelete.length} existing branches...`);
    for (let i = 0; i < idsToDelete.length; i += BATCH_SIZE) {
      await Promise.all(idsToDelete.slice(i, i + BATCH_SIZE).map(id =>
        base44.asServiceRole.entities.GroceryBranch.delete(id)
      ));
      if (i + BATCH_SIZE < idsToDelete.length) await sleep(500);
    }

    // bulkCreate של כולם מחדש
    console.log(`Creating ${mergedRecords.length} branches...`);
    for (let i = 0; i < mergedRecords.length; i += 100) {
      await base44.asServiceRole.entities.GroceryBranch.bulkCreate(mergedRecords.slice(i, i + 100));
      if (i + 100 < mergedRecords.length) await sleep(SLEEP_MS);
    }

    // שמירת שם הקובץ האחרון
    if (settings.length > 0) {
      await base44.asServiceRole.entities.SystemSetting.update(settings[0].id, { value: fileName });
    } else {
      await base44.asServiceRole.entities.SystemSetting.create({ key: 'shufersal_stores_last_file', value: fileName });
    }

    console.log(`Sync done: ${mergedRecords.length} branches written`);
    return Response.json({
      success: true,
      file: fileName,
      total: mergedRecords.length,
    });

  } catch (error) {
    console.error('syncShufersalBranchesFromStores error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});