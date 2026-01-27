import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

export const handler = async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // 1. Try to create a dummy business with phone numbers
        const business = await base44.entities.Business.create({
            name: "Test Business " + Date.now(),
            phone_numbers: [
                { number: "0501234567", has_whatsapp: true },
                { number: "0509876543", has_whatsapp: false }
            ]
        });
        
        return new Response(JSON.stringify({ success: true, business }), {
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