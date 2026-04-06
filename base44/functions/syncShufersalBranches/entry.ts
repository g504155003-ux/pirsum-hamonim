/**
 * syncShufersalBranches - מסנכרן את רשימת הסניפים של שופרסל למסד הנתונים
 * יש להריץ פעם ראשונה ידנית, ולאחר מכן פעם בשבוע
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const SHUFERSAL_URL = 'https://prices.shufersal.co.il/';
const CHAIN_ID = 'shufersal';

function detectSubChain(name) {
  if (name.startsWith('יש חסד')) return 'יש חסד';
  if (name.startsWith('יש ') || name.match(/^יש\b/)) return 'יש';
  if (name.startsWith('דיל')) return 'דיל';
  if (name.startsWith('שלי')) return 'שלי';
  if (name.includes('אקספרס')) return 'אקספרס';
  if (name.startsWith('BE ') || name.startsWith('Be ')) return 'BE';
  if (name.startsWith('יוניברס')) return 'יוניברס';
  if (name.startsWith('גוד מרקט')) return 'גוד מרקט';
  if (name.startsWith('המפיץ')) return 'המפיץ';
  if (name.startsWith('שערי רווחה')) return 'שערי רווחה';
  return 'שופרסל';
}

function extractCityAndAddress(fullName) {
  const dashIdx = fullName.indexOf('-');
  if (dashIdx === -1) return { city: fullName, address: '' };

  let withoutChain = fullName;
  const subChains = ['יש חסד ', 'יש ', 'דיל ', 'שלי ', 'אקספרס ', 'BE ', 'Be ', 'יוניברס ', 'גוד מרקט ', 'המפיץ ', 'שערי רווחה '];
  for (const sc of subChains) {
    if (withoutChain.startsWith(sc)) {
      withoutChain = withoutChain.slice(sc.length);
      break;
    }
  }

  const parts = withoutChain.split('-');
  return {
    city: parts[0].trim(),
    address: parts.slice(1).join('-').trim()
  };
}

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // מאפשר קריאה מאוטומציה (ללא משתמש) או מאדמין
    try {
      const user = await base44.auth.me();
      if (user?.role !== 'admin') {
        return Response.json({ error: 'Forbidden' }, { status: 403 });
      }
    } catch {
      // ייתכן שנקרא מאוטומציה ללא משתמש
    }

    // וידוא שיש רשומת רשת
    const existingChains = await base44.asServiceRole.entities.GroceryChain.filter({ chain_id: CHAIN_ID });
    if (existingChains.length === 0) {
      await base44.asServiceRole.entities.GroceryChain.create({
        chain_id: CHAIN_ID,
        name: 'שופרסל',
        source_url: SHUFERSAL_URL,
        logo_url: 'https://res.cloudinary.com/shufersal/image/upload/f_auto,q_auto/prod/site_resources/general_images/shufersal_red_logo.gif',
        is_active: true,
        last_scraped: new Date().toISOString()
      });
    }

    // גרידת עמוד HTML
    const htmlRes = await fetch(SHUFERSAL_URL, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PriceChecker/1.0)' }
    });

    if (!htmlRes.ok) {
      return Response.json({ error: `Failed to fetch HTML: ${htmlRes.status}` }, { status: 500 });
    }

    const html = await htmlRes.text();

    // חילוץ הסניפים מה-dropdown
    const storeRegex = /<option value="(\d+)">(\d+) - (.+?)<\/option>/g;
    let match;
    const branchesToUpsert = [];

    while ((match = storeRegex.exec(html)) !== null) {
      const id = match[1];
      const name = match[3].trim();
      if (id === '0') continue;

      const subChain = detectSubChain(name);
      const { city, address } = extractCityAndAddress(name);

      branchesToUpsert.push({
        branch_id: id,
        chain_id: CHAIN_ID,
        sub_chain: subChain,
        name: `${id} - ${name}`,
        city,
        address,
        is_active: true
      });
    }

    if (branchesToUpsert.length === 0) {
      return Response.json({ error: 'No branches found in HTML' }, { status: 500 });
    }

    // טוען את כל הסניפים הקיימים בבקשה אחת בלבד
    const existingBranches = await base44.asServiceRole.entities.GroceryBranch.filter({ chain_id: CHAIN_ID }, null, 500);
    const existingMap = {};
    for (const b of existingBranches) {
      existingMap[b.branch_id] = b;
    }

    const toCreate = [];
    const toUpdate = [];

    for (const branch of branchesToUpsert) {
      if (existingMap[branch.branch_id]) {
        toUpdate.push({ id: existingMap[branch.branch_id].id, data: branch });
      } else {
        toCreate.push(branch);
      }
    }

    let created = 0;
    let updated = 0;

    // יצירת סניפים חדשים במנות של 20
    const BATCH_SIZE = 20;
    for (let i = 0; i < toCreate.length; i += BATCH_SIZE) {
      const batch = toCreate.slice(i, i + BATCH_SIZE);
      await base44.asServiceRole.entities.GroceryBranch.bulkCreate(batch);
      created += batch.length;
      if (i + BATCH_SIZE < toCreate.length) await sleep(500);
    }

    // עדכון סניפים קיימים במנות של 10 (עם השהייה)
    for (let i = 0; i < toUpdate.length; i += 10) {
      const batch = toUpdate.slice(i, i + 10);
      await Promise.all(batch.map(({ id, data }) =>
        base44.asServiceRole.entities.GroceryBranch.update(id, {
          sub_chain: data.sub_chain,
          name: data.name,
          city: data.city,
          address: data.address,
          is_active: true
        })
      ));
      updated += batch.length;
      if (i + 10 < toUpdate.length) await sleep(500);
    }

    // עדכון זמן גרידה
    const chainRecord = await base44.asServiceRole.entities.GroceryChain.filter({ chain_id: CHAIN_ID });
    if (chainRecord.length > 0) {
      await base44.asServiceRole.entities.GroceryChain.update(chainRecord[0].id, {
        last_scraped: new Date().toISOString()
      });
    }

    // לוג
    await base44.asServiceRole.entities.GrocerySyncLog.create({
      chain_id: CHAIN_ID,
      sync_type: 'branches',
      status: 'success',
      records_processed: branchesToUpsert.length,
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString()
    });

    return Response.json({
      success: true,
      total: branchesToUpsert.length,
      created,
      updated
    });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});