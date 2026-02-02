import { createClientFromRequest } from 'npm:@base44/sdk@0.8.11';

export default Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // Verify admin
        const user = await base44.auth.me();
        if (!user || user.role !== 'admin') {
             return Response.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
        }

        // Fetch all businesses (assuming less than 1000 for this batch, otherwise would need pagination)
        const allBusinesses = await base44.asServiceRole.entities.Business.filter({}, '-created_date', 1000);
        
        const updatedBusinesses = [];
        const errors = [];
        
        for (const business of allBusinesses) {
            let needsUpdate = false;
            let newPhoneNumbers = [];
            
            if (Array.isArray(business.phone_numbers)) {
                // Check if any phone number is a string
                const hasStringPhone = business.phone_numbers.some(p => typeof p === 'string');
                
                if (hasStringPhone) {
                    needsUpdate = true;
                    newPhoneNumbers = business.phone_numbers.map(phone => {
                        if (typeof phone === 'string') {
                            return { number: phone, has_whatsapp: false };
                        }
                        return phone;
                    });
                }
            } else if (business.phone_numbers) {
                // If it exists but is not an array (edge case), make it an array
                // or if it's null/undefined, we ignore (handled by default [])
                 // but checking if it's truthy and not array handles some edge cases
            }
            
            if (needsUpdate) {
                try {
                    await base44.asServiceRole.entities.Business.update(business.id, {
                        phone_numbers: newPhoneNumbers
                    });
                    updatedBusinesses.push(business.name);
                } catch (e) {
                    errors.push({ name: business.name, error: e.message });
                }
            }
        }
        
        return Response.json({
            success: true,
            updatedCount: updatedBusinesses.length,
            updatedBusinesses: updatedBusinesses,
            errors: errors
        });
        
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});