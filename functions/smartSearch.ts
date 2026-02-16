import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';
import { differenceInDays, addDays } from 'npm:date-fns@3.6.0';

const isBusinessActiveSubscription = (business) => {
    if (!business.is_active) return false;
    if (!business.current_month_start_date) {
        return (business.total_recipients_sent || 0) > 0;
    }
    const monthStart = new Date(business.current_month_start_date);
    const savedRecipients = business.saved_recipients_for_next_month || 0;
    
    const currentSent = business.current_month_recipients_count || 0;
    const earnedExtraDays = currentSent >= 7 ? 30 : 0;

    const extraDays = (Math.floor(savedRecipients / 7) * 30) + earnedExtraDays;
    const monthEnd = addDays(monthStart, 30 + extraDays);
    
    return differenceInDays(monthEnd, new Date()) >= 0;
};

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const { query } = await req.json();

        if (!query) {
            return Response.json({ results: [] });
        }

        // Start parallel operations for maximum speed
        const [allActiveBusinesses, indices, llmRes] = await Promise.all([
            base44.entities.Business.filter({ is_active: true }, undefined, 1000),
            base44.entities.BusinessSearchIndex.filter({}, undefined, 1000),
            base44.integrations.Core.InvokeLLM({
                prompt: `
                    User Query: "${query}"
                    Task: Generate 15-20 precise Hebrew keywords to find relevant businesses.
                    
                    Guidelines:
                    1. Focus on the *intent* (e.g., "design ad" -> graphic design, branding, advertising).
                    2. Include synonyms, related professions, and variations.
                    3. If specific location mentioned, include it.
                    4. IMPORTANT: Return ONLY the JSON object.

                    Output JSON: { "keywords": ["word1", "word2"] }
                `,
                response_json_schema: {
                    type: "object",
                    properties: {
                        keywords: { type: "array", items: { type: "string" } }
                    }
                }
            }).catch(err => {
                console.warn("LLM failed, using fallback:", err);
                return { keywords: query.split(/\s+/) };
            })
        ]);

        // Process Keywords
        let keywords = [query];
        if (llmRes && llmRes.keywords) {
             const filteredKw = llmRes.keywords.filter(k => k.length > 1);
             keywords = [...new Set([...keywords, ...filteredKw])];
        }
        console.log("Search Keywords (Smart):", keywords);

        // Filter Active Businesses
        const activeBusinesses = allActiveBusinesses.filter(isBusinessActiveSubscription);
        const activeBusinessIds = new Set(activeBusinesses.map(b => b.id));
        const businessMap = new Map(activeBusinesses.map(b => [b.id, b]));

        if (activeBusinesses.length === 0) {
            return Response.json({ results: [], keywords });
        }
        
        // 4. Score
        const scored = indices
            .filter(idx => activeBusinessIds.has(idx.business_id)) // ONLY active businesses
            .map(idx => {
                let score = 0;
                const content = (idx.content || '').toLowerCase();
                const indexKeywords = (idx.keywords || []).join(' ').toLowerCase();
                const fullText = `${content} ${indexKeywords}`;
                
                keywords.forEach(kw => {
                    const term = kw.toLowerCase().trim();
                    if (!term) return;
                    
                    // Simple occurrence count
                    const matches = fullText.split(term).length - 1;
                    score += matches;
                    
                    // Bonus for exact query match in name
                    const business = businessMap.get(idx.business_id);
                    if (business && business.name.toLowerCase().includes(term)) {
                        score += 10;
                    }
                    // Bonus for exact query match in keywords
                    if (indexKeywords.includes(term)) {
                        score += 3;
                    }
                });
                
                return { business_id: idx.business_id, score };
            });

        // 5. Filter and Sort
        const topResults = scored
            .filter(item => item.score > 0) // Keep any match
            .sort((a, b) => b.score - a.score)
            .slice(0, 20); // Top 20

        const finalResults = topResults
            .map(item => businessMap.get(item.business_id))
            .filter(Boolean);

        return Response.json({ results: finalResults, keywords });

    } catch (error) {
        console.error('Smart search error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});