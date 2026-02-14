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

        // 1. LLM Expansion (Smart Understanding)
        let keywords = [query];
        try {
            const llmRes = await base44.integrations.Core.InvokeLLM({
                prompt: `
                    You are a smart search engine for a business directory in Israel (Ultra-Orthodox community).
                    User Query: "${query}"

                    GOAL: Generate 20-30 Hebrew search keywords to find ALL relevant businesses, even if the user uses different terminology.

                    STRATEGY:
                    1.  **Morphology & Stemming (CRITICAL)**: For every word, generate ALL its variations. 
                        *   Example: "עריכת" -> "עריכה", "עורך", "עורכת", "לערוך".
                        *   Example: "ספר" -> "ספרים", "בספר", "לספר".
                    2.  **Related Services & Professionals**: 
                        *   "עריכת ספר" (Edit book) -> MUST include "עימוד" (Layout), "עיצוב כריכה" (Cover design), "הוצאה לאור" (Publishing), "הדפסה" (Printing), "הגהה" (Proofreading).
                        *   "שיפוץ" (Renovation) -> "קבלן", "אינסטלטור", "חשמלאי", "צבע".
                    3.  **Synonyms**: "כתיבה" <-> "תוכן", "קופירייטינג".
                    4.  **Community Specifics**: Use terms common in the Haredi sector (e.g., "מכון", "גמ״ח" if relevant).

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
                // Filter out very short words (less than 2 chars) unless they are the exact query
                const filteredKw = llmRes.keywords.filter(k => k.length > 1 || k === query);
                keywords = [...new Set([...keywords, ...filteredKw])];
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
        
        // Filter out expired businesses
        const activeBusinesses = allBusinesses.filter(isBusinessActiveSubscription);
        const businessMap = new Map(activeBusinesses.map(b => [b.id, b]));
        
        const finalResults = topResults
            .map(item => businessMap.get(item.business_id))
            .filter(Boolean); // Remove if not found/inactive

        return Response.json({ results: finalResults, keywords });

    } catch (error) {
        console.error('Smart search error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});