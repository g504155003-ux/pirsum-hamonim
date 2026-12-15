import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';
import { ownershipReason } from '../../shared/businessOwnership.ts';

// בודקת אם המשתמש הנוכחי הוא בעל העסק — לפי מייל/יוצר (אם מחובר) או לפי fingerprint

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json().catch(() => ({}));
        const { businessId, fingerprint } = body || {};

        if (!businessId) {
            return Response.json({ error: 'Missing businessId' }, { status: 400 });
        }

        const business = await base44.asServiceRole.entities.Business.get(businessId);
        if (!business) {
            return Response.json({ isOwner: false });
        }

        let user = null;
        try {
            user = await base44.auth.me();
        } catch (_) {
            // לא מחובר — נבדק רק fingerprint
        }

        const reason = ownershipReason(business, user, fingerprint);
        return Response.json(reason ? { isOwner: true, reason } : { isOwner: false });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});
