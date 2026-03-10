import { createClientFromRequest } from 'npm:@base44/sdk@0.8.20';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (user?.role !== 'admin') {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        const pages = await base44.asServiceRole.entities.CategoryCityPage.list();
        const results = { success: 0, failed: 0, errors: [] };

        for (const page of pages) {
            try {
                await base44.asServiceRole.functions.invoke('generateCategoryCity', {
                    category: page.category,
                    city: page.city,
                    force_regenerate: true
                });
                results.success++;
                // Small delay to avoid rate limiting
                await new Promise(r => setTimeout(r, 500));
            } catch (err) {
                results.failed++;
                results.errors.push(`${page.category}-${page.city}: ${err.message}`);
            }
        }

        return Response.json({ done: true, total: pages.length, ...results });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});