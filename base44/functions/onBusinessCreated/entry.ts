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

                    // Check if page already exists
                    const existing = await base44.asServiceRole.entities.CategoryCityPage.filter({ slug });
                    if (existing && existing.length > 0) {
                        // Update business count only
                        await base44.asServiceRole.entities.CategoryCityPage.update(existing[0].id, {
                            business_count: (existing[0].business_count || 0) + 1
                        });
                        generated.push({ slug, action: 'updated_count' });
                        continue;
                    }

                    // Generate new page with AI content
                    const result = await base44.functions.invoke('generateCategoryCity', { category, city });
                    generated.push({ slug, action: 'created' });

                } catch (err) {
                    errors.push({ category, city, error: err.message });
                }
            }
        }

        return Response.json({ success: true, generated, errors });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});