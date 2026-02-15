import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // Optional: filter by date range if provided in payload
        // e.g. { days_back: 7 }
        const { days_back } = await req.json().catch(() => ({}));
        
        let query = { is_active: true };
        
        // If days_back is specified, we need to filter in memory as base44 filter might not support date math
        // Or we just fetch latest 50-100 businesses.
        
        const businesses = await base44.entities.Business.filter(query, '-created_date', 50);
        console.log(`Found ${businesses.length} recent businesses to verify/reindex.`);

        const results = [];
        const promises = [];

        // Index in parallel batches of 5 to avoid overwhelming resources
        const batchSize = 5;
        for (let i = 0; i < businesses.length; i += batchSize) {
            const batch = businesses.slice(i, i + batchSize);
            const batchPromises = batch.map(async (business) => {
                 try {
                    // Check date if needed
                    if (days_back) {
                        const created = new Date(business.created_date);
                        const cutoff = new Date();
                        cutoff.setDate(cutoff.getDate() - days_back);
                        if (created < cutoff) return null;
                    }

                    console.log(`Indexing ${business.name} (${business.id})...`);
                    // Call the indexing function directly using service role
                    const res = await base44.asServiceRole.functions.invoke('indexBusinessContent', { business_id: business.id });
                    return { id: business.id, name: business.name, success: true, details: res.data };
                } catch (err) {
                    console.error(`Failed to index ${business.id}:`, err);
                    return { id: business.id, name: business.name, success: false, error: err.message };
                }
            });
            
            const batchResults = await Promise.all(batchPromises);
            results.push(...batchResults.filter(Boolean));
        }

        return Response.json({ 
            total_processed: results.length, 
            success_count: results.filter(r => r.success).length,
            results 
        });

    } catch (error) {
        console.error('Reindex error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});