import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';
import { isAdminOrService } from '../../shared/authGuards.ts';
import * as cheerio from 'npm:cheerio@1.0.0-rc.12';
import pdf from 'npm:pdf-parse@1.1.1';
import { Buffer } from "node:buffer";

async function indexBusiness(base44, business) {
    try {
        let contentParts = [];
        
        // 2. Add Basic Info
        contentParts.push(business.name || '');
        contentParts.push(business.description || '');
        contentParts.push(business.detailed_description || ''); 
        if (business.categories) contentParts.push(business.categories.join(' '));
        if (business.locations) contentParts.push(business.locations.join(' '));

        // 3. Scrape Website
        if (business.website_url) {
            try {
                let url = business.website_url;
                if (!url.startsWith('http')) url = 'https://' + url;

                const response = await fetch(url, {
                    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Base44Bot/1.0)' },
                    signal: AbortSignal.timeout(5000) 
                });
                
                if (response.ok) {
                    const html = await response.text();
                    const $ = cheerio.load(html);
                    $('script, style, nav, footer, header').remove();
                    const text = $('body').text().replace(/\s+/g, ' ').trim();
                    contentParts.push(text.substring(0, 5000));
                }
            } catch (err) {
                console.warn(`Failed to scrape website for business ${business.id}:`, err.message);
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
                    console.warn(`Failed to parse PDF for business ${business.id}:`, err.message);
                }
            }
        }

        // 5. Clean and Combine
        const fullContent = contentParts
            .join(' ')
            .replace(/<[^>]*>/g, ' ') 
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
        const existingIndex = await base44.asServiceRole.entities.BusinessSearchIndex.filter({ business_id: business.id });
        
        if (existingIndex && existingIndex.length > 0) {
            await base44.asServiceRole.entities.BusinessSearchIndex.update(existingIndex[0].id, {
                content: fullContent,
                keywords: keywords,
                last_indexed: new Date().toISOString()
            });
        } else {
            await base44.asServiceRole.entities.BusinessSearchIndex.create({
                business_id: business.id,
                content: fullContent,
                keywords: keywords,
                last_indexed: new Date().toISOString()
            });
        }
        
        return { success: true, length: fullContent.length, keywords_count: keywords.length };

    } catch (err) {
        console.error(`Indexing logic failed for ${business.id}:`, err);
        throw err;
    }
}

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);

        // אבטחה: תהליך תחזוק כבד (scraping של אתרים, פירוק PDF, קריאות LLM) —
        // מותר רק למנהל מחובר או לזהות שירות פנימית, כדי למנוע ניצול משאבים ועלויות על ידי גורמים חיצוניים.
        if (!(await isAdminOrService(base44))) {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        // Optional: filter by date range if provided in payload
        const { days_back, offset = 0, batch_size = 10 } = await req.json().catch(() => ({}));
        
        // Fetch recent businesses
        // If days_back provided, filter in memory after fetching a reasonable amount (e.g. 50)
        const businesses = await base44.asServiceRole.entities.Business.filter({ is_active: true }, '-created_date', 1000);
        console.log(`Found ${businesses.length} recent businesses to verify.`);

        const results = [];
        
        // Filter by date if needed
        const cutoff = days_back ? new Date(Date.now() - days_back * 24 * 60 * 60 * 1000) : null;
        
        const filteredBusinesses = businesses.filter(b => {
             if (!cutoff) return true;
             return new Date(b.created_date) >= cutoff;
        });
        const safeOffset = Math.max(0, Math.floor(Number(offset) || 0));
        const safeBatch = Math.min(20, Math.max(1, Math.floor(Number(batch_size) || 10)));
        const targetBusinesses = filteredBusinesses.slice(safeOffset, safeOffset + safeBatch);

        console.log(`Processing ${targetBusinesses.length} businesses...`);

        // Process sequentially to be safe and avoid timeouts/rate limits
        for (const business of targetBusinesses) {
            console.log(`Indexing ${business.name} (${business.id})...`);
            try {
                const res = await indexBusiness(base44, business);
                results.push({ 
                    id: business.id, 
                    name: business.name, 
                    success: true,
                    details: res 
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
            total_processed: results.length,
            eligible_total: filteredBusinesses.length,
            next_offset: safeOffset + targetBusinesses.length < filteredBusinesses.length ? safeOffset + targetBusinesses.length : null, 
            success_count: results.filter(r => r.success).length,
            results 
        });

    } catch (error) {
        console.error('Reindex error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});