import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const { query } = await req.json();

        if (!query) {
            return Response.json({ results: [] });
        }

        // 1. LLM Expansion (Smart Understanding)
        let keywords = [query];
        try {
            const llmRes = await base44.integrations.Core.InvokeLLM({
                prompt: `
                    You are a search assistant for a directory of businesses (Orthodox Jewish community in Israel).
                    The user is searching for: "${query}".
                    
                    Analyze the intent and extract 10-20 relevant keywords and synonyms in Hebrew.
                    
                    CRITICAL INSTRUCTIONS:
                    1. If the user searches for a specific task or service (e.g., "Capital Declaration", "Renovation"), YOU MUST include the PROFESSIONALS who perform it (e.g., "Tax Consultant", "Accountant", "Contractor").
                    2. If the user searches for a problem, include the solution providers.
                    
                    Include:
                    - Professionals and Job Titles (e.g., "Tax Consultant", "CPA", "Bookkeeper" for "Tax Return")
                    - Related business categories
                    - Synonyms and related terms
                    - The original terms
                    
                    Return ONLY a JSON object: { "keywords": ["word1", "word2", ...] }
                `,
                response_json_schema: {
                    type: "object",
                    properties: {
                        keywords: { type: "array", items: { type: "string" } }
                    }
                }
            });
            
            if (llmRes && llmRes.keywords) {
                keywords = [...new Set([...keywords, ...llmRes.keywords])];
            }
        } catch (e) {
            console.warn("LLM expansion failed, using raw query", e);
        }

        console.log("Search Keywords:", keywords);

        // 2. Fetch Index
        // Note: For larger datasets, this should be paginated or use a real search engine.
        // For < 1000 businesses, fetching all text is acceptable (~2-5MB).
        const indices = await base44.entities.BusinessSearchIndex.filter({}, undefined, 1000);
        
        // 3. Score
        const scored = indices.map(idx => {
            let score = 0;
            const content = (idx.content || '').toLowerCase();
            
            keywords.forEach(kw => {
                const term = kw.toLowerCase().trim();
                if (!term) return;
                
                // Simple occurrence count
                const matches = content.split(term).length - 1;
                score += matches;
                
                // Bonus for exact query match
                if (content.includes(query.toLowerCase())) {
                    score += 5;
                }
            });
            
            return { business_id: idx.business_id, score };
        });

        // 4. Filter and Sort
        const topResults = scored
            .filter(item => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 20); // Top 20

        if (topResults.length === 0) {
            return Response.json({ results: [], keywords });
        }

        // 5. Hydrate Business Data
        // We can't filter by array of IDs efficiently in one call if the list is long, 
        // but for 20 items we can fetch all or filter with a loop?
        // Base44 filter doesn't support "in" operator easily in all versions.
        // Safest is to fetch all active businesses (cached in frontend usually, but here we are backend)
        // OR make 20 calls (slower)
        // OR fetch all active businesses and filter in memory.
        
        const allBusinesses = await base44.entities.Business.filter({ is_active: true }, undefined, 1000);
        const businessMap = new Map(allBusinesses.map(b => [b.id, b]));
        
        const finalResults = topResults
            .map(item => businessMap.get(item.business_id))
            .filter(Boolean); // Remove if not found/inactive

        return Response.json({ results: finalResults, keywords });

    } catch (error) {
        console.error('Smart search error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});