/**
 * scrapeShufersal - גורד את רשימת הסניפים וקבצי המחירים של שופרסל
 * מחזיר רשימת סניפים עם הקישורים להורדה וזמני עדכון
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const SHUFERSAL_URL = 'https://prices.shufersal.co.il/';

// זיהוי תת-רשת לפי שם הסניף
function detectSubChain(branchName) {
  const name = branchName.trim();
  if (name.startsWith('יש חסד')) return 'יש חסד';
  if (name.startsWith('יש ')) return 'יש';
  if (name.startsWith('דיל')) return 'דיל';
  if (name.startsWith('שלי')) return 'שלי';
  if (name.startsWith('אקספרס') || name.includes('אקספרס')) return 'אקספרס';
  if (name.startsWith('BE ') || name === 'BE') return 'BE';
  if (name.startsWith('יוניברס')) return 'יוניברס';
  if (name.startsWith('גוד מרקט')) return 'גוד מרקט';
  if (name.startsWith('המפיץ')) return 'המפיץ';
  return 'שופרסל';
}

// חילוץ עיר מהשם
function extractCity(branchName) {
  const parts = branchName.split('-');
  if (parts.length >= 2) {
    return parts[0].replace(/^(יש חסד|יש|דיל|שלי|אקספרס|BE|יוניברס|גוד מרקט|המפיץ)\s*/i, '').trim();
  }
  return '';
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const payload = await req.json().catch(() => ({}));
    const storeId = payload.store_id || '0'; // 0 = כל הסניפים, מספר = סניף ספציפי

    // גרידת עמוד HTML
    const htmlRes = await fetch(`${SHUFERSAL_URL}?StoreId=${storeId}&sortdir=DESC&sort=Time`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PriceChecker/1.0)' }
    });

    if (!htmlRes.ok) {
      return Response.json({ error: `Failed to fetch: ${htmlRes.status}` }, { status: 500 });
    }

    const html = await htmlRes.text();

    // חילוץ רשימת הסניפים מה-dropdown
    const branches = [];
    const storeRegex = /<option value="(\d+)">(\d+) - (.+?)<\/option>/g;
    let match;
    while ((match = storeRegex.exec(html)) !== null) {
      const id = match[1];
      const name = match[3].trim();
      if (id === '0') continue;
      branches.push({
        branch_id: id,
        name: `${id} - ${name}`,
        display_name: name,
        sub_chain: detectSubChain(name),
        city: extractCity(name)
      });
    }

    // חילוץ קבצים מהטבלה
    const files = [];
    // פורמט: <tr> עם td's: שם, סניף, קטגוריה, סוג קובץ, גודל, זמן עדכון, הורדה
    const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    const tdRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    const linkRegex = /href="([^"]*FileObject[^"]*)"/i;
    const timeRegex = /(\d{1,2}\/\d{1,2}\/\d{4}\s+\d{1,2}:\d{2}:\d{2}\s*[AP]M)/i;
    const typeRegex = /\b(price|pricefull|promo|promofull)\b/i;

    let rowMatch;
    while ((rowMatch = rowRegex.exec(html)) !== null) {
      const rowContent = rowMatch[1];
      const cells = [];
      let tdMatch;
      const tdRe = /<td[^>]*>([\s\S]*?)<\/td>/gi;
      while ((tdMatch = tdRe.exec(rowContent)) !== null) {
        cells.push(tdMatch[1].replace(/<[^>]+>/g, '').trim());
      }

      if (cells.length < 4) continue;

      // חיפוש קישור הורדה
      const linkMatch = linkRegex.exec(rowContent);
      if (!linkMatch) continue;

      const downloadUrl = linkMatch[1];
      if (!downloadUrl.includes('FileObject')) continue;

      // זמן עדכון
      const timeMatch = timeRegex.exec(rowContent);
      const updateTime = timeMatch ? timeMatch[1] : null;

      // סוג קובץ
      const typeMatch = typeRegex.exec(downloadUrl + ' ' + cells.join(' '));
      const fileType = typeMatch ? typeMatch[1].toLowerCase() : 'unknown';

      // מזהה סניף מהשם
      const branchNumMatch = downloadUrl.match(/(\d{3,})-(\d{3})-/);
      const branchId = branchNumMatch ? branchNumMatch[2] : null;

      files.push({
        branch_id: branchId,
        file_type: fileType,
        download_url: downloadUrl.startsWith('http') ? downloadUrl : `${SHUFERSAL_URL}${downloadUrl}`,
        update_time: updateTime,
        file_name: downloadUrl.split('/').pop()
      });
    }

    return Response.json({
      branches: branches.slice(0, 5), // מוחזרים 5 ראשונים לבדיקה
      total_branches: branches.length,
      files: files.slice(0, 20),
      total_files: files.length
    });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});