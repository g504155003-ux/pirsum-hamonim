import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // Fetch all active businesses
        // We use filter with limit 1000 to get as many as possible
        const businesses = await base44.entities.Business.filter({ is_active: true }, undefined, 1000);
        
        console.log(`Found ${businesses.length} active businesses to reindex.`);

        const results = [];
        
        // Process sequentially to avoid rate limits / overwhelming the system
        for (const business of businesses) {
            console.log(`Indexing ${business.name} (${business.id})...`);
            try {
                // Invoke the indexing function for this business
                // Using fire-and-forget might be faster but we want to know if it succeeds.
                // However, to prevent timeout of THIS function, maybe we should just trigger them?
                // But invoke awaits the response. 
                // Let's await to be safe and report results.
                
                const res = await base44.functions.invoke('indexBusinessContent', { business_id: business.id });
                
                results.push({ 
                    id: business.id, 
                    name: business.name, 
                    success: true,
                    details: res.data 
                });
            } catch (err) {
                console.error(`Failed to index ${business.id}:`, err);
                results.push({ 
                    id: business.id, 
                    name: business.name, 
                    success: false, 
                    error: err.message 
                });
            }
        }

        return Response.json({ 
            total: businesses.length, 
            success_count: results.filter(r => r.success).length,
            results 
        });

    } catch (error) {
        console.error('Reindex all error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});