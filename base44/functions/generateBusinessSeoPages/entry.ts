/**
 * generateBusinessSeoPages
 * יוצר/מעדכן רשומות BusinessSeoPage לכל שילוב אפשרי של עסק × קטגוריה × עיר.
 * מופעל מהאוטומציה "יצירת דפי SEO לעסק" (עם event.entity_id) או ידנית עם business_id.
 * כל הפעולות מתבצעות ב-service role — כתיבה ל-BusinessSeoPage מוגבלת למנהל ב-RLS.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

function makeSlugPart(text) {
  if (!text) return '';
  return String(text).trim().replace(/\s+/g, '-');
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const db = base44.asServiceRole.entities;

    const body = await req.json().catch(() => ({}));
    const targetId = body?.business_id || body?.event?.entity_id || body?.entity_id || body?.trigger?.entity_id;
    if (!targetId) {
      return Response.json({ error: 'חסר business_id' }, { status: 400 });
    }

    const biz = await db.Business.get(targetId).catch((e) => (e?.status === 404 ? null : Promise.reject(e)));
    if (!biz) {
      return Response.json({ error: 'עסק לא נמצא' }, { status: 404 });
    }

    const categories = (biz.categories || []).filter(Boolean);
    const addressCities = (biz.addresses || []).map((a) => a?.city).filter(Boolean);
    const allCities = [...new Set([...(biz.locations || []).filter(Boolean), ...addressCities])];

    // מחיקת הדפים הקודמים של העסק — הרשומות נגזרות מהעסק ונבנות מחדש
    await db.BusinessSeoPage.deleteMany({ business_id: targetId }).catch(() => {});

    const businessSlugPart = makeSlugPart(biz.name);
    const pages = [];

    for (const category of categories) {
      for (const city of allCities) {
        pages.push({
          business_id: targetId,
          business_name: biz.name,
          category,
          city,
          slug: `${businessSlugPart}/${makeSlugPart(category)}/${makeSlugPart(city)}`,
          business_slug: businessSlugPart,
          h1_title: `${biz.name} - ${category} - ${city}`,
          meta_title: `${biz.name} | ${category} ב${city} | פרסום המונים`,
          meta_description: `מחפשים ${category} ב${city}? הכירו את ${biz.name}. ${biz.description ? String(biz.description).substring(0, 100) : ''}`,
          is_active: biz.is_active || false,
        });
      }
    }

    if (!pages.length) {
      return Response.json({ success: true, created: 0, business: biz.name });
    }

    const created = await db.BusinessSeoPage.bulkCreate(pages);
    const count = Array.isArray(created) ? created.length : pages.length;

    return Response.json({ success: true, created: count, business: biz.name });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}