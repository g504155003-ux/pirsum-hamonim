import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// בודקת אם המשתמש הנוכחי הוא בעל העסק
// בדיקה 1: email (אם מחובר)
// בדיקה 2: fingerprint (גם אם לא מחובר)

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

        // בדיקה 1: email (רק אם המשתמש מחובר)
        try {
            const user = await base44.auth.me();
            if (user) {
                const isOwnerByEmail =
                    user.email === business.owner_email ||
                    user.email === business.created_by;
                if (isOwnerByEmail) {
                    return Response.json({ isOwner: true, reason: 'email' });
                }
            }
        } catch (_) {
            // לא מחובר — ממשיכים לבדיקה הבאה
        }

        // בדיקה 2: fingerprint
        if (fingerprint && (business.owner_fingerprints || []).includes(fingerprint)) {
            return Response.json({ isOwner: true, reason: 'fingerprint' });
        }

        return Response.json({ isOwner: false });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});