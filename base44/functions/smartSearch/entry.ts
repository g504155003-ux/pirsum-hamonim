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
                    Task: Generate 20-30 precise Hebrew keywords to find relevant businesses. This is a business directory for the Orthodox Jewish community in Israel and worldwide.
                    
                    Guidelines:
                    1. Focus on the *intent* (e.g., "design ad" -> גרפיקה, עיצוב, מיתוג, פרסום, מדיה).
                    2. Include synonyms, related professions, Hebrew and English variations.
                    3. GEOGRAPHIC EXPANSION (critical): If a city/region is mentioned, always expand to all related terms:
                       - "ניו יורק" / "New York" / "NY" → also add: ארצות הברית, אמריקה, USA, ניו יורק, בורו פארק, בני ברק של אמריקה, וילאמסבורג, מונסי, לייקווד
                       - "לונדון" → also add: אנגליה, בריטניה, UK, גולדרס גרין
                       - "בני ברק" → also add: גוש דן, מרכז, רמת גן, פתח תקווה
                       - "ירושלים" → also add: בית שמש, מודיעין עילית, בירה
                       - Any city → also add the country/region/district it belongs to
                    4. SEMANTIC EXPANSION: Expand concepts to related services:
                       - "קייטרינג" → also add: אירועים, שמחות, בר מצווה, חתונה, אוכל, הכנת מזון
                       - "רואה חשבון" → also add: מיסים, ביקורת, חשבונאות, כספים, הנהלת חשבונות
                       - "גרפיקה" → also add: עיצוב, מיתוג, לוגו, פרסום, דפוס, ברושורים
                    5. If query is in English, add Hebrew equivalents and vice versa.
                    6. IMPORTANT: Return ONLY the JSON object.

                    Output JSON: { "keywords": ["word1", "word2"], "expanded_query": "enriched search string" }
                `,
                response_json_schema: {
                    type: "object",
                    properties: {
                        keywords: { type: "array", items: { type: "string" } },
                        expanded_query: { type: "string" }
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
        
        // Build Index Map
        const indexMap = new Map();
        if (indices) {
            indices.forEach(idx => indexMap.set(idx.business_id, idx));
        }

        // 4. Score ALL Active Businesses (Fallback to raw data if index missing)
        const scored = activeBusinesses.map(business => {
            let score = 0;
            const idx = indexMap.get(business.id);
            
            // Text Sources
            const name = (business.name || '').toLowerCase();
            const description = (business.description || '').toLowerCase();
            const detailedDescription = (business.detailed_description || '').toLowerCase();
            const categories = (business.categories || []).join(' ').toLowerCase();
            const locations = (business.locations || []).join(' ').toLowerCase();
            const addresses = (business.addresses || []).map(a => `${a.city || ''} ${a.street || ''}`).join(' ').toLowerCase();
            const keywords_field = (business.keywords || []).join(' ').toLowerCase();
            
            const indexContent = idx ? (idx.content || '').toLowerCase() : '';
            const indexKeywords = idx ? (idx.keywords || []).join(' ').toLowerCase() : '';

            keywords.forEach(kw => {
                const term = kw.toLowerCase().trim();
                if (!term) return;
                
                // 1. Exact Name Match (Highest Priority)
                if (name.includes(term)) score += 15;
                
                // 2. Category Match (High Priority)
                if (categories.includes(term)) score += 10;

                // 3. Description Match
                if (description.includes(term)) score += 5;

                // 4. Detailed Description
                if (detailedDescription.includes(term)) score += 4;

                // 5. Keywords field
                if (keywords_field.includes(term)) score += 6;

                // 6. Index/Keywords Match
                if (indexKeywords.includes(term)) score += 5;
                if (indexContent.includes(term)) score += 1;

                // 7. Location / Address Match
                if (locations.includes(term)) score += 5;
                if (addresses.includes(term)) score += 4;
            });
            
            return { business, score };
        });

        // 5. Filter and Sort
        const topResults = scored
            .filter(item => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 50)
            .map(item => item.business);

        return Response.json({ results: topResults, keywords });

    } catch (error) {
        console.error('Smart search error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});