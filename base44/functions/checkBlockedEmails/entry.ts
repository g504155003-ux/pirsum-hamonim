import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const MONTHS_TO_BLOCK = 3;

// Pre-flight check: given a businessId + list of candidate emails,
// returns which of them are blocked (already sent to in the last 3 months).
// Uses asServiceRole to read recipients_history (may be filtered from frontend).
Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { businessId, emails } = await req.json();

        if (!businessId || !Array.isArray(emails)) {
            return Response.json({ error: 'Missing businessId or emails array' }, { status: 400 });
        }

        const businesses = await base44.asServiceRole.entities.Business.filter({ id: businessId });
        if (!businesses || businesses.length === 0) {
            return Response.json({ error: 'Business not found' }, { status: 404 });
        }

        const business = businesses[0];

        if (business.owner_email !== user.email && user.role !== 'admin') {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        const history = Array.isArray(business.recipients_history) ? business.recipients_history : [];
        const cutoff = new Date();
        cutoff.setMonth(cutoff.getMonth() - MONTHS_TO_BLOCK);

        // Map of recently-sent email -> latest sent_date (within cutoff)
        const recentMap = new Map();
        for (const h of history) {
            if (!h?.email || !h?.sent_date) continue;
            const sentAt = new Date(h.sent_date);
            if (sentAt > cutoff) {
                const e = String(h.email).toLowerCase().trim();
                const existing = recentMap.get(e);
                if (!existing || sentAt > existing) {
                    recentMap.set(e, sentAt);
                }
            }
        }

        const blocked = [];
        for (const rawEmail of emails) {
            const e = String(rawEmail || '').toLowerCase().trim();
            if (!e) continue;
            if (recentMap.has(e)) {
                const sentDate = recentMap.get(e);
                const blockedUntil = new Date(sentDate);
                blockedUntil.setMonth(blockedUntil.getMonth() + MONTHS_TO_BLOCK);
                blocked.push({
                    email: rawEmail,
                    sent_date: sentDate.toISOString(),
                    blocked_until: blockedUntil.toISOString()
                });
            }
        }

        return Response.json({
            blocked,
            recent_history: Array.from(recentMap.entries()).map(([email, sentDate]) => ({
                email,
                sent_date: sentDate.toISOString()
            }))
        });

    } catch (error) {
        console.error('Error checking blocked emails:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});