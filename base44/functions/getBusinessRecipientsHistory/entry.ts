import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

// Returns recipients_history + pending_recipients_to_send + invalid_emails_history
// for a business owned by the authenticated user.
// We use asServiceRole because these fields may be filtered out from regular
// frontend reads (privacy/RLS) — but the owner is allowed to see them.
Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { businessId } = await req.json();

        if (!businessId) {
            return Response.json({ error: 'Missing businessId' }, { status: 400 });
        }

        const businesses = await base44.asServiceRole.entities.Business.filter({ id: businessId });

        if (!businesses || businesses.length === 0) {
            return Response.json({ error: 'Business not found' }, { status: 404 });
        }

        const business = businesses[0];

        // Verify ownership (or admin)
        if (business.owner_email !== user.email && user.role !== 'admin') {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        return Response.json({
            recipients_history: Array.isArray(business.recipients_history) ? business.recipients_history : [],
            pending_recipients_to_send: Array.isArray(business.pending_recipients_to_send) ? business.pending_recipients_to_send : [],
            invalid_emails_history: Array.isArray(business.invalid_emails_history) ? business.invalid_emails_history : []
        });

    } catch (error) {
        console.error('Error fetching recipients history:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});