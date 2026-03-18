import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';

export default Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        
        if (!user) {
            return new Response(JSON.stringify({ success: false, message: "User not logged in" }), { 
                status: 200, // Return 200 to avoid frontend errors cluttering console, just ignore
                headers: { "Content-Type": "application/json" } 
            });
        }

        const { category, search_term } = await req.json();
        
        if (!category && !search_term) {
            return new Response(JSON.stringify({ success: true }), { headers: { "Content-Type": "application/json" } });
        }

        // Find existing preferences
        const prefs = await base44.entities.UserPreference.filter({ user_email: user.email }, 1);
        let userPref = prefs.data && prefs.data.length > 0 ? prefs.data[0] : null;

        if (!userPref) {
            // Create new
            userPref = await base44.entities.UserPreference.create({
                user_email: user.email,
                recent_categories: category ? [category] : [],
                recent_searches: search_term ? [search_term] : []
            });
        } else {
            // Update existing
            const updates = {};
            
            if (category) {
                let cats = userPref.recent_categories || [];
                // Remove existing if present to move to top
                cats = cats.filter(c => c !== category);
                // Add to front
                cats.unshift(category);
                // Keep last 10
                updates.recent_categories = cats.slice(0, 10);
            }

            if (search_term) {
                let searches = userPref.recent_searches || [];
                searches = searches.filter(s => s !== search_term);
                searches.unshift(search_term);
                updates.recent_searches = searches.slice(0, 10);
            }

            if (Object.keys(updates).length > 0) {
                await base44.entities.UserPreference.update(userPref.id, updates);
            }
        }

        return new Response(JSON.stringify({ success: true }), { headers: { "Content-Type": "application/json" } });
    } catch (error) {
        console.error("Error updating preferences:", error);
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
    }
});