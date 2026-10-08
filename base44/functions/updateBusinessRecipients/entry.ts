import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { businessId, updateData, send_method } = await req.json();

        if (!businessId || !updateData) {
            return Response.json({ error: 'Missing required parameters' }, { status: 400 });
        }

        // Fetch the business to verify ownership
        const businesses = await base44.asServiceRole.entities.Business.filter({ id: businessId });
        
        if (!businesses || businesses.length === 0) {
            return Response.json({ error: 'Business not found' }, { status: 404 });
        }

        const business = businesses[0];

        // Verify ownership through owner_email
        if (business.owner_email !== user.email && user.role !== 'admin') {
            return Response.json({ error: 'Forbidden: You do not own this business' }, { status: 403 });
        }

        // אין חסימת שליחה חוזרת — כל שליחת דיוור יזום מקנה נקודת קידום אחת לחודש.
        // נשמר רק מנגנון המיזוג כדי לא לאבד היסטוריה קיימת כשהלקוח שולח נתונים חלקיים (light data).
        let safeUpdateData = updateData;
        if (Array.isArray(updateData.recipients_history)) {
            const existingHistory = Array.isArray(business.recipients_history) ? business.recipients_history : [];
            const existingKeys = new Set(
                existingHistory.map(h => `${String(h?.email || '').toLowerCase().trim()}|${h?.sent_date || ''}`)
            );

            if (safeUpdateData.recipients_history.length < existingHistory.length) {
                const merged = [...existingHistory];
                for (const entry of safeUpdateData.recipients_history) {
                    const e = String(entry?.email || '').toLowerCase().trim();
                    const key = `${e}|${entry?.sent_date || ''}`;
                    if (!existingKeys.has(key)) {
                        merged.push(entry);
                    }
                }
                safeUpdateData = { ...safeUpdateData, recipients_history: merged };
            }
        }

        // Update the business with service role privileges
        const updatedBusiness = await base44.asServiceRole.entities.Business.update(businessId, safeUpdateData);

        return Response.json({ 
            success: true, 
            business: updatedBusiness 
        });

    } catch (error) {
        console.error('Error updating business recipients:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});