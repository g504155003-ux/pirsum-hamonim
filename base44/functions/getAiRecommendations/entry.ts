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

export default Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return new Response(JSON.stringify({ recommendations: [] }), { 
                headers: { "Content-Type": "application/json" } 
            });
        }

        // 1. Fetch User Data (Preferences & Favorites)
        const [prefsResult, favoritesResult] = await Promise.all([
            base44.entities.UserPreference.filter({ user_email: user.email }, 1),
            base44.entities.Favorite.filter({ user_email: user.email })
        ]);

        const userPref = prefsResult.data && prefsResult.data.length > 0 ? prefsResult.data[0] : null;
        const favorites = favoritesResult.data || [];

        // If no history, return empty (frontend will show generic content)
        if (!userPref && favorites.length === 0) {
            return new Response(JSON.stringify({ recommendations: [] }), { 
                headers: { "Content-Type": "application/json" } 
            });
        }

        // 2. Fetch Active Businesses (Limit to most recent 50 to fit in context)
        const businessesResult = await base44.entities.Business.filter({ is_active: true }, '-created_date', 100); // Increased limit to account for filtered items
        let businesses = businessesResult.data || [];

        // Filter by subscription status
        businesses = businesses.filter(isBusinessActiveSubscription);

        if (businesses.length === 0) {
            return new Response(JSON.stringify({ recommendations: [] }), { 
                headers: { "Content-Type": "application/json" } 
            });
        }

        // 3. Prepare Prompt
        const favoriteIds = favorites.map(f => f.business_id);
        const favoriteBusinesses = businesses.filter(b => favoriteIds.includes(b.id)).map(b => b.name);
        
        const userProfile = {
            recent_categories: userPref?.recent_categories || [],
            recent_searches: userPref?.recent_searches || [],
            favorite_businesses: favoriteBusinesses
        };

        const candidates = businesses.map(b => ({
            id: b.id,
            name: b.name,
            description: b.description,
            categories: b.categories,
            city: b.locations ? b.locations.join(", ") : ""
        }));

        // 4. Invoke LLM
        const prompt = `
            User Preferences: ${JSON.stringify(userProfile)}
            
            Candidate Businesses: ${JSON.stringify(candidates)}
            
            Task: detailed analysis of the user preferences and the candidate businesses.
            Recommend exactly 4 businesses from the candidates list that best match the user's interests.
            Prioritize businesses in categories the user viewed or searched for.
            Also consider businesses similar to their favorites.
            
            Return ONLY a JSON object with a "recommended_ids" array containing the IDs of the 4 businesses.
        `;

        const llmResponse = await base44.asServiceRole.integrations.Core.InvokeLLM({
            prompt: prompt,
            response_json_schema: {
                type: "object",
                properties: {
                    recommended_ids: {
                        type: "array",
                        items: { type: "string" }
                    }
                },
                required: ["recommended_ids"]
            }
        });

        const recommendedIds = llmResponse.recommended_ids || [];

        // 5. Return full business objects
        const recommendedBusinesses = businesses.filter(b => recommendedIds.includes(b.id));

        return new Response(JSON.stringify({ recommendations: recommendedBusinesses }), { 
            headers: { "Content-Type": "application/json" } 
        });

    } catch (error) {
        console.error("Error generating recommendations:", error);
        return new Response(JSON.stringify({ error: error.message, recommendations: [] }), { 
            status: 200, // Fail gracefully
            headers: { "Content-Type": "application/json" } 
        });
    }
});