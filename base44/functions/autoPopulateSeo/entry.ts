import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

// Helper to process a single business
async function processBusiness(base44, business) {
    if (business.seo_title && business.seo_description && business.keywords?.length > 0) {
        return { id: business.id, name: business.name, status: 'skipped' };
    }

    try {
        const prompt = `
        Act as an SEO expert for Israeli businesses.
        Analyze the following business details and generate Hebrew SEO metadata.
        
        Business Name: ${business.name}
        Description: ${business.description || ''}
        Categories: ${business.categories?.join(', ') || ''}
        Location: ${business.addresses?.[0]?.city || business.locations?.join(', ') || ''}

        Return a JSON object with:
        1. "seo_title": Catchy title, max 60 chars, includes business name and main keyword.
        2. "seo_description": Compelling description, max 160 chars, encourages clicking.
        3. "keywords": Array of 10 relevant Hebrew keywords/phrases.

        Output JSON only.
        `;

        const response = await base44.asServiceRole.integrations.Core.InvokeLLM({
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

        // Parse response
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

// Helper for concurrent processing with limited concurrency
async function processBatch(base44, businesses, concurrency = 5) {
    const results = [];
    for (let i = 0; i < businesses.length; i += concurrency) {
        const chunk = businesses.slice(i, i + concurrency);
        const chunkResults = await Promise.all(chunk.map(b => processBusiness(base44, b)));
        results.push(...chunkResults);
    }
    return results;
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
        let { limit = 50, offset = 0, concurrency = 5 } = await req.json().catch(() => ({}));
        
        // Fetch businesses
        // Note: Fetching more than limit to ensure we find enough candidates if many are skipped
        // But for simplicity, let's just stick to the requested limit for now.
        const businesses = await base44.entities.Business.list('-created_date', limit, offset);

        const processedResults = await processBatch(base44, businesses, concurrency);

        const summary = {
            total_fetched: businesses.length,
            updated: processedResults.filter(r => r.status === 'updated').length,
            skipped: processedResults.filter(r => r.status === 'skipped').length,
            errors: processedResults.filter(r => r.status === 'error').length
        };

        return Response.json({ 
            success: true, 
            summary,
            results: processedResults
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});