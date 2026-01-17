import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        let email, reason;
        try {
            const body = await req.json();
            email = body.email;
            reason = body.reason || '';
        } catch (parseError) {
            console.error('Failed to parse request body:', parseError);
            return Response.json({ error: 'Invalid request body' }, { status: 400 });
        }

        if (!email) {
            return Response.json({ error: 'Missing email parameter' }, { status: 400 });
        }

        // בדיקה אם המייל כבר ברשימת ביטול ההרשמה
        const existing = await base44.asServiceRole.entities.UnsubscribeList.filter({ email });
        
        if (existing.length === 0) {
            // הוספת המייל לרשימת ביטול ההרשמה
            await base44.asServiceRole.entities.UnsubscribeList.create({
                email,
                unsubscribe_date: new Date().toISOString(),
                unsubscribe_reason: reason
            });
        }

        return Response.json({ 
            success: true, 
            message: 'ביטול ההרשמה בוצע בהצלחה',
            email 
        });
    } catch (error) {
        console.error('Error in handleUnsubscribe:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});