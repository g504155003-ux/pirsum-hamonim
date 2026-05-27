/**
 * bulkCreateBusinessSeoPages
 * יוצר דפי SEO לכל שילוב של עסק × קטגוריה × עיר (כמו "אינדקס עסקים").
 * מדלג על דפים קיימים (לפי slug) — לא מוחק כלום.
 * רץ בריצות batch על עסקים פעילים.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

function makeSlugPart(text) {
    if (!text) return '';
    return text.trim().replace(/\s+/g, '-');
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
    }

    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (user?.role !== 'admin') {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        const body = await req.json().catch(() => ({}));
        const batchSize = body.batch_size || 10; // עסקים לריצה
        const offset = body.offset || 0;

        // שלוף עסקים פעילים
        const businesses = await base44.asServiceRole.entities.Business.filter(
            { is_active: true }, 'name', 500
        );

        const total = businesses.length;
        const batch = businesses.slice(offset, offset + batchSize);

        // בנה את כל הקומבינציות של ה-batch (עסק × קטגוריה × עיר)
        const allCombos = [];
        for (const biz of batch) {
            const categories = (biz.categories || []).filter(Boolean);
            const locations = (biz.locations || []).filter(Boolean);
            const addressCities = (biz.addresses || []).map(a => a.city).filter(Boolean);
            const allCities = [...new Set([...locations, ...addressCities])];

            if (categories.length === 0 || allCities.length === 0) continue;

            const businessSlugPart = makeSlugPart(biz.name);
            for (const category of categories) {
                for (const city of allCities) {
                    const slug = `${businessSlugPart}/${makeSlugPart(category)}/${makeSlugPart(city)}`;
                    allCombos.push({
                        business_id: biz.id,
                        business_name: biz.name,
                        business_slug: businessSlugPart,
                        category,
                        city,
                        slug,
                        h1_title: `${biz.name} - ${category} - ${city}`,
                        meta_title: `${biz.name} | ${category} ב${city} | פרסום המונים`,
                        meta_description: `מחפשים ${category} ב${city}? הכירו את ${biz.name}. ${biz.description ? biz.description.substring(0, 100) : ''}`,
                        is_active: true
                    });
                }
            }
        }

        // שלוף slugs קיימים — שאילתה אחת לכל עסק ב-batch כדי לא לעבור rate limit
        const existingSlugs = new Set();
        for (const biz of batch) {
            const results = await base44.asServiceRole.entities.BusinessSeoPage.filter(
                { business_id: biz.id }, undefined, 1000
            ).catch(() => []);
            results.forEach(p => p.slug && existingSlugs.add(p.slug));
            await sleep(200);
        }

        const toCreate = allCombos.filter(c => !existingSlugs.has(c.slug));
        const skipped = allCombos.length - toCreate.length;

        let created = 0;
        const errors = [];
        if (toCreate.length > 0) {
            try {
                await base44.asServiceRole.entities.BusinessSeoPage.bulkCreate(toCreate);
                created = toCreate.length;
            } catch (err) {
                errors.push(err.message);
            }
        }

        const nextOffset = offset + batchSize;
        const hasMore = nextOffset < total;

        return Response.json({
            done: !hasMore,
            total_combos: total,
            current_offset: offset,
            next_offset: hasMore ? nextOffset : null,
            batch_processed: batch.length,
            created,
            skipped,
            errors: errors.slice(0, 5),
            new_pages: toCreate.slice(0, created).map(p => ({ slug: p.slug, business_name: p.business_name, category: p.category, city: p.city }))
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});