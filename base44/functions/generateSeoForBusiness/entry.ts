import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const payload = await req.json();
        
        const { event, data } = payload;
        
        // Validate event
        if (!event || event.entity_name !== 'Business') {
             return Response.json({ message: 'Invalid event' }, { status: 400 });
        }

        const businessId = event.entity_id;
        
        // Use provided data or fetch if missing/incomplete
        let business = data;
        if (payload.payload_too_large || !business) {
            business = await base44.asServiceRole.entities.Business.get(businessId);
        }

        if (!business) {
            return Response.json({ message: 'Business not found' }, { status: 404 });
        }

        // Generate SEO using LLM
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

        const seoData = typeof response === 'string' ? JSON.parse(response) : response;

        // Update the business using service role
        await base44.asServiceRole.entities.Business.update(businessId, {
            seo_title: seoData.seo_title,
            seo_description: seoData.seo_description,
            keywords: seoData.keywords
        });

        console.log(`SEO generated successfully for business ${businessId}`);
        return Response.json({ success: true, businessId });

    } catch (error) {
        console.error("Error generating SEO:", error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});