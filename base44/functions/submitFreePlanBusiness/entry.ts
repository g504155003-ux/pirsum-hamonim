import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// מסמן עסק כהגיש את המסלול החינמי (3 חודשי פרסום) -
// יוצר 21 נמענים וירטואליים כדי שהמערכת תתייחס לעסק כמוכן לאישור.
// פעולה זו דורשת עדכון שדות שאינם פתוחים ל-RLS של בעל עסק רגיל,
// ולכן חייבת לעבור דרך service role לאחר אימות בעלות.

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json().catch(() => ({}));
        const { businessId } = body || {};

        if (!businessId) {
            return Response.json({ error: 'Missing businessId' }, { status: 400 });
        }

        const businesses = await base44.asServiceRole.entities.Business.filter({ id: businessId });
        if (!businesses || businesses.length === 0) {
            return Response.json({ error: 'Business not found' }, { status: 404 });
        }
        const business = businesses[0];

        const isAdmin = user.role === 'admin';
        const isOwner = business.created_by === user.email || business.owner_email === user.email;

        if (!isAdmin && !isOwner) {
            return Response.json({ error: 'Forbidden — not the business owner' }, { status: 403 });
        }

        const today = new Date().toISOString().split('T')[0];
        const currentMonth = today.substring(0, 7);
        const virtualRecipients = Array.from({ length: 21 }, (_, i) => ({
            email: `free-virtual-${Date.now()}-${i}@system`,
            sent_date: today,
            month: currentMonth,
            type: 'promotion'
        }));

        const updated = await base44.asServiceRole.entities.Business.update(businessId, {
            current_month_recipients_count: 21,
            total_recipients_sent: 21,
            recipients_history: [...(business.recipients_history || []), ...virtualRecipients],
            pending_recipients_to_send: [],
            is_draft: false
        });

        return Response.json(updated);
    } catch (error) {
        console.error('submitFreePlanBusiness error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});