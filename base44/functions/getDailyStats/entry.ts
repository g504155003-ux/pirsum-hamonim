import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // Admin check
        const user = await base44.auth.me();
        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Unauthorized' }, { status: 403 });
        }

        const payload = await req.json().catch(() => ({}));
        const dateStr = payload.date || "2026-02-12";
        
        // Israel Timezone (Assuming UTC+2 for Feb)
        const start = new Date(`${dateStr}T00:00:00+02:00`).toISOString();
        const end = new Date(`${dateStr}T23:59:59.999+02:00`).toISOString();

        // Helper function to count entities created in the time range
        const countInDateRange = async (entityName) => {
            // Using service role to access all data including Users
            // Fetching with a limit of 1000 - assuming daily volume won't exceed this
            const items = await base44.asServiceRole.entities[entityName].filter({
                created_date: { $gte: start, $lte: end }
            }, '-created_date', 1000); 
            return items.length;
        };

        const [newBusinesses, newRecommendations, newUsers] = await Promise.all([
            countInDateRange('Business'),
            countInDateRange('Recommendation'),
            countInDateRange('User')
        ]);

        return Response.json({
            date: dateStr,
            stats: {
                new_businesses: newBusinesses,
                new_recommendations: newRecommendations,
                new_users: newUsers,
                views: "Not tracked daily" 
            }
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});