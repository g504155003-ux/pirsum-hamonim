/**
 * bulkGenerateBusinessSeoPages
 * רץ בריצות של batch על עסקים פעילים ויוצר דפי SEO.
 * קורא עם { offset: N } להמשיך מנקודה מסוימת.
 */
import { createClient } from 'npm:@base44/sdk@0.8.25';

function makeSlugPart(text) {
  if (!text) return '';
  return text.trim().replace(/\s+/g, '-');
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function withRetry(fn, retries = 4, baseDelay = 3000) {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (err) {
      const isRL = err?.message?.includes('Rate limit') || err?.message?.includes('429');
      if (isRL && i < retries - 1) {
        const delay = baseDelay * Math.pow(2, i);
        console.warn(`Rate limit — ממתין ${delay}ms`);
        await sleep(delay);
      } else {
        throw err;
      }
    }
  }
}

Deno.serve(async (req) => {
  const appId = Deno.env.get('BASE44_APP_ID');
  const serviceToken = req.headers.get('base44-service-authorization');
  const base44 = createClient({ appId, serverUrl: 'https://base44.app', serviceToken });

  const body = await req.json().catch(() => ({}));
  const offset = parseInt(body.offset || 0);
  const BATCH_SIZE = 15; // עסקים לריצה
  const MAX_MS = 90 * 1000; // 90 שניות
  const startTime = Date.now();

  try {
    const businesses = await withRetry(() =>
      base44.asServiceRole.entities.Business.filter({ is_active: true }, 'name', 500)
    );

    const total = businesses.length;
    const batch = businesses.slice(offset, offset + BATCH_SIZE);

    console.log(`עסקים סה"כ: ${total} | מעבד offset ${offset}–${offset + batch.length}`);

    let totalCreated = 0;
    let processed = 0;
    let failed = 0;

    for (const biz of batch) {
      if (Date.now() - startTime > MAX_MS) {
        console.log('מגבלת זמן — עוצרים');
        break;
      }

      try {
        const categories = (biz.categories || []).filter(Boolean);
        const locations = (biz.locations || []).filter(Boolean);
        const addressCities = (biz.addresses || []).map(a => a.city).filter(Boolean);
        const allCities = [...new Set([...locations, ...addressCities])];

        if (categories.length === 0 || allCities.length === 0) {
          console.log(`⏭️ "${biz.name}" — דילוג (אין קטגוריות/ערים)`);
          processed++;
          continue;
        }

        // מחיקת דפים ישנים
        const existingPages = await withRetry(() =>
          base44.asServiceRole.entities.BusinessSeoPage.filter({ business_id: biz.id }, undefined, 1000)
        );
        for (const page of existingPages) {
          await withRetry(() => base44.asServiceRole.entities.BusinessSeoPage.delete(page.id));
        }

        const businessSlugPart = makeSlugPart(biz.name);

        for (const category of categories) {
          for (const city of allCities) {
            const pageData = {
              business_id: biz.id,
              business_name: biz.name,
              category,
              city,
              slug: `${businessSlugPart}/${makeSlugPart(category)}/${makeSlugPart(city)}`,
              business_slug: businessSlugPart,
              h1_title: `${biz.name} - ${category} - ${city}`,
              meta_title: `${biz.name} | ${category} ב${city} | פרסום המונים`,
              meta_description: `מחפשים ${category} ב${city}? הכירו את ${biz.name}. ${biz.description ? biz.description.substring(0, 100) : ''}`,
              is_active: true
            };
            await withRetry(() => base44.asServiceRole.entities.BusinessSeoPage.create(pageData));
            totalCreated++;
          }
        }

        console.log(`✅ "${biz.name}" — ${categories.length * allCities.length} דפים`);
        processed++;
        await sleep(500);

      } catch (err) {
        console.error(`❌ "${biz.name}": ${err.message}`);
        failed++;
        processed++;
      }
    }

    const nextOffset = offset + batch.length;
    const isDone = nextOffset >= total;

    console.log(`סיום batch | נוצרו: ${totalCreated} | נכשלו: ${failed} | הבא: ${nextOffset}/${total}`);
    return Response.json({ success: true, processed, totalCreated, failed, nextOffset, total, isDone });

  } catch (error) {
    console.error('שגיאה כללית:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});