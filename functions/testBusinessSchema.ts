import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

export const handler = async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // 1. Create a dummy business
        const business = await base44.entities.Business.create({
            name: "Test Business Update " + Date.now(),
            phone_numbers: []
        });

        // 2. Update with pending_changes
        const updated = await base44.entities.Business.update(business.id, {
            has_pending_changes: true,
            pending_changes: {
                name: "Updated Name",
                phone_numbers: [
                     { number: "0501112222", has_whatsapp: true }
                ]
            }
        });
        
        return new Response(JSON.stringify({ success: true, updated }), {
            headers: { "content-type": "application/json" },
        });

    } catch (error) {
        return new Response(JSON.stringify({ 
            success: false, 
            error: error.message,
            stack: error.stack,
            details: error
        }), {
            headers: { "content-type": "application/json" },
            status: 500
        });
    }
};

Deno.serve(handler);