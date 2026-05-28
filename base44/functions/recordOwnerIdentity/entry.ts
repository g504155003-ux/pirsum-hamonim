import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// פונקציה לשמירת IP ו-fingerprint של בעל העסק
// נקראת בעת יצירה/עדכון עסק כדי לזהות את הבעל בצפיות עתידיות

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json().catch(() => ({}));
        const { businessId, fingerprint } = body || {};

        if (!businessId) {
            return Response.json({ error: 'Missing businessId' }, { status: 400 });
        }

        // קבלת ה-IP של הבעל מה-headers
        const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
            || req.headers.get('x-real-ip')
            || 'unknown';

        const business = await base44.asServiceRole.entities.Business.get(businessId);
        if (!business) {
            return Response.json({ error: 'Business not found' }, { status: 404 });
        }

        const isOwner = business.created_by === user.email || business.owner_email === user.email;
        const isAdmin = user.role === 'admin';

        if (!isOwner && !isAdmin) {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        // עדכון רשימות IP ו-fingerprint (ללא כפילויות, מקסימום 10 ערכים)
        const currentIps = business.owner_ips || [];
        const currentFingerprints = business.owner_fingerprints || [];

        const newIps = ip !== 'unknown' && !currentIps.includes(ip)
            ? [...currentIps, ip].slice(-10)
            : currentIps;

        const newFingerprints = fingerprint && !currentFingerprints.includes(fingerprint)
            ? [...currentFingerprints, fingerprint].slice(-10)
            : currentFingerprints;

        await base44.asServiceRole.entities.Business.update(businessId, {
            owner_ips: newIps,
            owner_fingerprints: newFingerprints
        });

        return Response.json({ success: true });
    } catch (error) {
        console.error('recordOwnerIdentity error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});