/**
 * generateBusinessSeoPages
 * יוצר/מעדכן רשומות BusinessSeoPage לכל שילוב אפשרי של עסק × קטגוריה × עיר
 * מופעל אוטומטית בעת יצירת/עדכון עסק, או ידנית עם business_id
 */
import { createClient } from 'npm:@base44/sdk@0.8.25';

function makeSlugPart(text) {
  if (!text) return '';
  return text.trim().replace(/\s+/g, '-');
}

Deno.serve(async (req) => {
  try {
    const appId = Deno.env.get('BASE44_APP_ID');
    const serviceToken = req.headers.get('base44-service-authorization');
    const base44 = createClient({ appId, serverUrl: 'https://base44.app', serviceToken });
    const body = await req.json().catch(() => ({}));

    const { business_id, event } = body;
    // תמיכה בקריאה ידנית (business_id) ובאוטומציה (event.entity_id)
    const targetId = business_id || event?.entity_id;

    if (!targetId) {
      return Response.json({ error: 'חסר business_id' }, { status: 400 });
    }

    const business = await base44.asServiceRole.entities.Business.filter({ id: targetId }, undefined, 1);
    if (!business || !business[0]) {
      return Response.json({ error: 'עסק לא נמצא' }, { status: 404 });
    }
    const biz = business[0];

    const categories = (biz.categories || []).filter(Boolean);
    const locations = (biz.locations || []).filter(Boolean);
    // גם ערים מתוך addresses
    const addressCities = (biz.addresses || []).map(a => a.city).filter(Boolean);
    const allCities = [...new Set([...locations, ...addressCities])];

    // מחק דפים ישנים של העסק הזה
    const existingPages = await base44.asServiceRole.entities.BusinessSeoPage.filter(
      { business_id: targetId }, undefined, 1000
    );
    for (const page of existingPages) {
      try {
        await base44.asServiceRole.entities.BusinessSeoPage.delete(page.id);
      } catch (e) {
        // ייתכן שהדף כבר נמחק על ידי ריצה מקבילה — נתעלם ונמשיך
        console.log(`דף ${page.id} כבר לא קיים, מדלג`);
      }
    }

    // צור את כל הצירופים
    const created = [];
    const businessSlugPart = makeSlugPart(biz.name);

    for (const category of categories) {
      for (const city of allCities) {
        const categorySlug = makeSlugPart(category);
        const citySlug = makeSlugPart(city);
        const slug = `${businessSlugPart}/${categorySlug}/${citySlug}`;
        const h1 = `${biz.name} - ${category} - ${city}`;
        const metaTitle = `${biz.name} | ${category} ב${city} | פרסום המונים`;
        const metaDescription = `מחפשים ${category} ב${city}? הכירו את ${biz.name}. ${biz.description ? biz.description.substring(0, 100) : ''}`;

        const record = await base44.asServiceRole.entities.BusinessSeoPage.create({
          business_id: targetId,
          business_name: biz.name,
          category,
          city,
          slug,
          business_slug: businessSlugPart,
          h1_title: h1,
          meta_title: metaTitle,
          meta_description: metaDescription,
          is_active: biz.is_active || false
        });
        created.push(record);
      }
    }

    console.log(`✅ נוצרו ${created.length} דפי SEO לעסק "${biz.name}"`);
    return Response.json({ success: true, created: created.length, business: biz.name });

  } catch (error) {
    console.error('Error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});