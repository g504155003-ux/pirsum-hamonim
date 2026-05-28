import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// פונקציה לרישום צפייה בעסק — בודקת אם הצופה הוא בעל העסק
// אם כן, לא מעלה את מספר הצפיות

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
            return Response.json({ error: 'Business not found' }, { status: 404 });
        }

        // בדיקה 1: האם המשתמש מחובר והוא הבעלים?
        let isOwner = false;
        try {
            const user = await base44.auth.me();
            if (user) {
                isOwner = business.created_by === user.email || business.owner_email === user.email;
            }
        } catch (_) {
            // לא מחובר — ממשיכים לבדיקות אחרות
        }

        if (!isOwner) {
            // בדיקה 2: fingerprint
            if (fingerprint && (business.owner_fingerprints || []).includes(fingerprint)) {
                isOwner = true;
            }
        }

        if (!isOwner) {
            // בדיקה 3: IP
            const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
                || req.headers.get('x-real-ip')
                || null;
            if (ip && (business.owner_ips || []).includes(ip)) {
                isOwner = true;
            }
        }

        if (isOwner) {
            return Response.json({ counted: false, reason: 'owner' });
        }

        // לא הבעל — מעלים את מספר הצפיות
        const newCount = (business.view_count || 0) + 1;
        await base44.asServiceRole.entities.Business.update(businessId, { view_count: newCount });

        return Response.json({ counted: true, view_count: newCount });
    } catch (error) {
        console.error('recordViewCount error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});