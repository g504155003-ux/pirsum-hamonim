import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';
import Fuse from 'npm:fuse.js@7.0.0';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const { query } = await req.json();

        if (!query) {
            return Response.json({ results: [] });
        }

        // 1. LLM Expansion (Smart Understanding)
        let expandedTerms = [query];
        
        try {
            const llmRes = await base44.integrations.Core.InvokeLLM({
                prompt: `
                    You are a search intelligence engine for a business directory (Orthodox Jewish community in Israel).
                    User Query: "${query}"
                    
                    Tasks:
                    1. Correct typos (Hebrew/English).
                    2. Identify the core intent (e.g. "small business consulting" -> "Business Consultant", "Accountant").
                    3. Generate a list of 5-10 specific search terms (keywords, profession names, synonyms).
                    
                    Return JSON:
                    {
                        "corrected_query": "string (fixed typo)",
                        "search_terms": ["term1", "term2", ...]
                    }
                `,
                response_json_schema: {
                    type: "object",
                    properties: {
                        corrected_query: { type: "string" },
                        search_terms: { type: "array", items: { type: "string" } }
                    }
                }
            });
            
            if (llmRes) {
                 if (llmRes.corrected_query) expandedTerms.push(llmRes.corrected_query);
                 if (llmRes.search_terms) expandedTerms = [...expandedTerms, ...llmRes.search_terms];
            }
        } catch (e) {
            console.warn("LLM expansion failed", e);
        }

        // Remove duplicates and empty strings
        expandedTerms = [...new Set(expandedTerms.map(t => t.trim()).filter(Boolean))];
        console.log("Search Terms:", expandedTerms);

        // 2. Fetch Index
        // Fetching top 1000 records
        const indices = await base44.entities.BusinessSearchIndex.filter({}, undefined, 1000);
        
        if (!indices || indices.length === 0) {
             return Response.json({ results: [], keywords: expandedTerms });
        }

        // 3. Fuzzy Search with Fuse.js
        const fuseOptions = {
            includeScore: true,
            keys: ['content', 'keywords'],
            threshold: 0.3, // Allows fuzzy matching (0.0 = exact, 1.0 = match anything)
            ignoreLocation: true,
            useExtendedSearch: true
        };

        const fuse = new Fuse(indices, fuseOptions);

        // Search for any of the expanded terms using OR logic
        // "term1 | term2 | term3"
        const fuseQueryString = expandedTerms.join(" | ");
        
        let searchResults = fuse.search(fuseQueryString);

        // 4. Hydrate and Sort
        // searchResults is [{ item, score }] where lower score is better
        const topHits = searchResults.slice(0, 20);

        if (topHits.length === 0) {
            return Response.json({ results: [], keywords: expandedTerms });
        }

        const allBusinesses = await base44.entities.Business.filter({ is_active: true }, undefined, 1000);
        const businessMap = new Map(allBusinesses.map(b => [b.id, b]));
        
        const finalResults = topHits
            .map(hit => {
                const business = businessMap.get(hit.item.business_id);
                // Return business with score for potential debugging/sorting
                return business ? { ...business, searchScore: hit.score } : null;
            })
            .filter(Boolean);

        return Response.json({ results: finalResults, keywords: expandedTerms });

    } catch (error) {
        console.error('Smart search error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});