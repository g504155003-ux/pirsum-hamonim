import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

// This function is triggered by automation when a business is created or updated
Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } });
    }

    try {
        const base44 = createClientFromRequest(req);
        const payload = await req.json();

        const business = payload.data;
        const entityId = payload.event?.entity_id;

        if (!business || !business.is_active) {
            return Response.json({ success: true, message: 'Business not active, skipping' });
        }

        // Trim whitespace from locations and address cities
        const cleanedLocations = (business.locations || []).map(l => l?.trim()).filter(Boolean);
        const cleanedAddresses = (business.addresses || []).map(a => ({ ...a, city: a.city?.trim() || a.city }));
        const needsClean = 
            cleanedLocations.some((l, i) => l !== (business.locations || [])[i]) ||
            cleanedAddresses.some((a, i) => a.city !== (business.addresses || [])[i]?.city);
        if (needsClean && entityId) {
            await base44.asServiceRole.entities.Business.update(entityId, {
                locations: cleanedLocations,
                addresses: cleanedAddresses
            });
        }

        const categories = business.categories || [];
        if (business.main_category && !categories.includes(business.main_category)) {
            categories.push(business.main_category);
        }
        const cities = cleanedLocations;

        if (categories.length === 0 || cities.length === 0) {
            return Response.json({ success: true, message: 'No categories or cities, skipping' });
        }

        const MAX_GENERATIONS_PER_RUN = 3;
        const generated = [];
        const errors = [];

        // Generate a page for each category × city combination
        for (const category of categories) {
            for (const city of cities) {
                try {
                    const slug = `${category}-${city}`
                        .trim()
                        .replace(/\s+/g, '-')
                        .replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');

                    // A page that already has text needs nothing. An empty or missing page gets AI text.
                    const existing = await base44.asServiceRole.entities.CategoryCityPage.filter({ slug });
                    const page = existing?.[0];
                    if (page?.intro_paragraph) continue;

                    // Limit AI calls per run; remaining pages are filled on later runs
                    if (generated.length >= MAX_GENERATIONS_PER_RUN) continue;

                    await base44.functions.invoke('generateCategoryCity', { category, city, force_regenerate: !!page });
                    generated.push({ slug, action: page ? 'filled' : 'created' });
                    console.log('category page generated:', slug);

                } catch (err) {
                    errors.push({ category, city, error: err.message });
                    console.error('category page failed:', category, city, err.message);
                }
            }
        }

        return Response.json({ success: true, generated, errors });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});