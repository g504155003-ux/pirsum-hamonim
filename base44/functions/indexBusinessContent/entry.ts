import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';
import { scanWebsite, summarizeSite } from '../../shared/siteScan.ts';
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

        // 3. Scrape Website (home + up to 3 relevant inner pages) and summarize it with AI.
        // Skip a fresh re-scan if the URL is unchanged and it was scanned successfully within 7 days (unless force).
        const prevIndex = await base44.asServiceRole.entities.BusinessSearchIndex.filter({ business_id });
        const prev = prevIndex && prevIndex[0];
        const currentUrl = String(business.website_url || '').trim();
        const scannedRecently = prev && prev.site_scan_status === 'ok' && prev.site_scan_url === currentUrl
            && prev.site_scanned_at && (Date.now() - new Date(prev.site_scanned_at).getTime()) < 7 * 24 * 3600 * 1000;

        let siteSummary = prev?.site_summary || '';
        let siteScanStatus = prev?.site_scan_status || 'no_url';
        let siteScannedAt = prev?.site_scanned_at || null;

        if (!currentUrl) {
            siteSummary = '';
            siteScanStatus = 'no_url';
            siteScannedAt = null;
        } else {
            // The page text is always re-read (cheap, keeps search content current);
            // the AI summary is regenerated only if the URL changed, it is stale (>7 days) or force is set.
            const scan = await scanWebsite(currentUrl);
            if (scan.status === 'ok') {
                contentParts.push(scan.text);
                if (!scannedRecently || body.force || !siteSummary) {
                    siteSummary = await summarizeSite(base44, business.name || '', scan.text) || '';
                    siteScannedAt = new Date().toISOString();
                }
                siteScanStatus = 'ok';
            } else {
                siteScanStatus = scan.status;
                siteScannedAt = new Date().toISOString();
                if (prev?.site_scan_url !== currentUrl) siteSummary = '';
            }
        }
        if (siteSummary) contentParts.push(siteSummary);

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
                last_indexed: new Date().toISOString(),
                site_summary: siteSummary,
                site_scan_status: siteScanStatus,
                site_scanned_at: siteScannedAt,
                site_scan_url: currentUrl
            });
        } else {
            await base44.asServiceRole.entities.BusinessSearchIndex.create({
                business_id: business_id,
                content: fullContent,
                keywords: keywords,
                last_indexed: new Date().toISOString(),
                site_summary: siteSummary,
                site_scan_status: siteScanStatus,
                site_scanned_at: siteScannedAt,
                site_scan_url: currentUrl
            });
        }

        return Response.json({ success: true, site_scan_status: siteScanStatus, length: fullContent.length, keywords_count: keywords.length });

    } catch (error) {
        console.error('Indexing error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});