import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        // Admin only check
        const user = await base44.auth.me();
        if (user?.role !== 'admin') return Response.json({error: 'Unauthorized'}, {status: 403});

        // Fetch active businesses (limit 50 to avoid timeout)
        const businesses = await base44.entities.Business.filter({ is_active: true }, undefined, 50);
        
        let count = 0;
        for (const bus of businesses) {
            try {
                // Fire and forget - or await? Await to not flood
                await base44.functions.invoke('indexBusinessContent', { business_id: bus.id });
                count++;
            } catch (e) {
                console.error(`Failed to index ${bus.name}:`, e);
            }
        }
        return Response.json({ indexed: count, total: businesses.length });
    } catch (e) {
        return Response.json({ error: e.message });
    }
});