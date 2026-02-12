import { createClientFromRequest } from 'npm:@base44/sdk@0.8.11';

// Helper to process a batch of businesses
async function processBusiness(base44, business) {
    if (business.seo_title && business.seo_description && business.keywords?.length > 0) {
        return { id: business.id, name: business.name, status: 'skipped (already has SEO)' };
    }

    try {
        const prompt = `
        Act as an SEO expert for Israeli businesses.
        Analyze the following business details and generate Hebrew SEO metadata.
        
        Business Name: ${business.name}
        Description: ${business.description || ''}
        Categories: ${business.categories?.join(', ') || ''}
        Location: ${business.address?.city || business.locations?.join(', ') || ''}

        Return a JSON object with:
        1. "seo_title": Catchy title, max 60 chars, includes business name and main keyword.
        2. "seo_description": Compelling description, max 160 chars, encourages clicking.
        3. "keywords": Array of 10 relevant Hebrew keywords/phrases.

        Output JSON only.
        `;

        const response = await base44.integrations.Core.InvokeLLM({
            prompt: prompt,
            response_json_schema: {
                type: "object",
                properties: {
                    seo_title: { type: "string" },
                    seo_description: { type: "string" },
                    keywords: { type: "array", items: { type: "string" } }
                },
                required: ["seo_title", "seo_description", "keywords"]
            }
        });

        // Parse response if it's a string (though response_json_schema should return object)
        const seoData = typeof response === 'string' ? JSON.parse(response) : response;

        // Update the business
        await base44.entities.Business.update(business.id, {
            seo_title: seoData.seo_title,
            seo_description: seoData.seo_description,
            keywords: seoData.keywords
        });

        return { id: business.id, name: business.name, status: 'updated' };

    } catch (error) {
        console.error(`Error processing business ${business.name}:`, error);
        return { id: business.id, name: business.name, status: 'error', error: error.message };
    }
}

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // Check for admin
        const user = await base44.auth.me();
        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Unauthorized. Admin only.' }, { status: 403 });
        }

        // Get payload params
        let { limit = 5, offset = 0 } = await req.json().catch(() => ({}));
        
        // Fetch businesses (getting a batch to process)
        // Note: list() usually takes sort and limit. We'll grab a chunk.
        // If we want to process ALL, we'd need a more robust background job, 
        // but for this implementation we'll allow processing in batches.
        const businesses = await base44.entities.Business.list('-created_date', limit, offset);

        const results = [];
        
        // Process in parallel with a small concurrency limit is safer, but loop is fine for small batches
        for (const business of businesses) {
            const result = await processBusiness(base44, business);
            results.push(result);
        }

        return Response.json({ 
            success: true, 
            processed: results.length,
            results 
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});