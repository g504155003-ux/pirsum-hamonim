import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

export const handler = async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // 1. Create a dummy business (inactive by default)
        const business = await base44.entities.Business.create({
            name: "Test Direct Update " + Date.now(),
            phone_numbers: []
        });

        // 2. Update phone_numbers directly
        const payload = {
            phone_numbers: [
                 { "number": "035538783", "has_whatsapp": false }
            ]
        };

        const updated = await base44.entities.Business.update(business.id, payload);
        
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