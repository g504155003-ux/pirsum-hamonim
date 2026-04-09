import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';
import * as cheerio from 'npm:cheerio@1.0.0-rc.12';
import pdf from 'npm:pdf-parse@1.1.1';
import { Buffer } from "node:buffer";

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json();
        // Support both direct calls and automation payloads
        const business_id = body.business_id || body.event?.entity_id || body.data?.id;

        if (!business_id) {
            console.error("Missing business_id in payload:", JSON.stringify(body));
            return Response.json({ error: 'business_id is required' }, { status: 400 });
        }

        // 1. Fetch Business Data (use asServiceRole since this runs from entity automation without user context)
        const businesses = await base44.asServiceRole.entities.Business.filter({ id: business_id });
        if (!businesses || businesses.length === 0) {
            return Response.json({ error: 'Business not found' }, { status: 404 });
        }
        const business = businesses[0];

        let contentParts = [];
        
        // 2. Add Basic Info
        contentParts.push(business.name || '');
        contentParts.push(business.description || '');
        contentParts.push(business.detailed_description || ''); // Contains HTML, we'll strip it later or just append
        if (business.categories) contentParts.push(business.categories.join(' '));
        if (business.locations) contentParts.push(business.locations.join(' '));

        // 3. Scrape Website
        if (business.website_url) {
            try {
                // Add https if missing
                let url = business.website_url;
                if (!url.startsWith('http')) url = 'https://' + url;

                const response = await fetch(url, {
                    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Base44Bot/1.0)' },
                    signal: AbortSignal.timeout(5000) // 5s timeout
                });
                
                if (response.ok) {
                    const html = await response.text();
                    const $ = cheerio.load(html);
                    // Remove scripts, styles
                    $('script, style, nav, footer, header').remove();
                    const text = $('body').text().replace(/\s+/g, ' ').trim();
                    contentParts.push(text.substring(0, 5000)); // Limit to 5000 chars
                }
            } catch (err) {
                console.warn(`Failed to scrape website for business ${business_id}:`, err.message);
            }
        }

        // 4. Parse PDFs
        if (business.pdf_files && business.pdf_files.length > 0) {
            for (const file of business.pdf_files) {
                try {
                    if (!file.url) continue;
                    const response = await fetch(file.url);
                    if (!response.ok) continue;

                    const arrayBuffer = await response.arrayBuffer();
                    const buffer = Buffer.from(arrayBuffer);
                    
                    const data = await pdf(buffer);
                    if (data.text) {
                        contentParts.push(data.text.replace(/\s+/g, ' ').trim().substring(0, 5000));
                    }
                } catch (err) {
                    console.warn(`Failed to parse PDF for business ${business_id}:`, err.message);
                }
            }
        }

        // 5. Clean and Combine
        const fullContent = contentParts
            .join(' ')
            .replace(/<[^>]*>/g, ' ') // Strip HTML tags
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();

        // 5.5 Generate Keywords using LLM
        let keywords = [];
        try {
            const llmRes = await base44.asServiceRole.integrations.Core.InvokeLLM({
                prompt: `
                    Analyze the following business content and generate 30-40 Hebrew keywords for a search engine.
                    Include:
                    1. Synonyms for the main service (e.g. עיצוב -> גרפיקה, מיתוג, לוגו).
                    2. Related services (e.g. שיפוץ -> אינסטלציה, חשמל, צבע).
                    3. Target audience (e.g. נשים, חרדי, עסקים).
                    4. Variations of the business name.
                    
                    Business Name: ${business.name}
                    Content Sample: ${fullContent.substring(0, 1000)}...

                    Output strictly JSON: { "keywords": ["word1", "word2", ...] }
                `,
                response_json_schema: {
                    type: "object",
                    properties: {
                        keywords: { type: "array", items: { type: "string" } }
                    }
                }
            });
            if (llmRes && llmRes.keywords) {
                keywords = llmRes.keywords;
            }
        } catch (err) {
            console.warn(`Failed to generate keywords for ${business.name}:`, err.message);
        }

        // 6. Update/Create Index
        const existingIndex = await base44.asServiceRole.entities.BusinessSearchIndex.filter({ business_id });
        
        if (existingIndex && existingIndex.length > 0) {
            await base44.asServiceRole.entities.BusinessSearchIndex.update(existingIndex[0].id, {
                content: fullContent,
                keywords: keywords,
                last_indexed: new Date().toISOString()
            });
        } else {
            await base44.asServiceRole.entities.BusinessSearchIndex.create({
                business_id: business_id,
                content: fullContent,
                keywords: keywords,
                last_indexed: new Date().toISOString()
            });
        }

        return Response.json({ success: true, length: fullContent.length, keywords_count: keywords.length });

    } catch (error) {
        console.error('Indexing error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});