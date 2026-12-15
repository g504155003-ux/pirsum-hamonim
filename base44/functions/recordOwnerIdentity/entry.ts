import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// פונקציה לשמירת IP ו-fingerprint של בעל העסק
// נקראת בעת יצירת עסק ובכניסה לאזור האישי — לזיהוי הבעל בצפיות ובהמלצות

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json().catch(() => ({}));
        const { businessId, fingerprint } = body || {};

        // קבלת ה-IP של הבעל מה-headers
        const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
            || req.headers.get('x-real-ip')
            || 'unknown';

        // בלי businessId — כל העסקים הרשומים על המייל המחובר (כניסה לאזור האישי)
        let businesses: any[] = [];
        if (businessId) {
            const business = await base44.asServiceRole.entities.Business.get(businessId);
            if (!business) {
                return Response.json({ error: 'Business not found' }, { status: 404 });
            }
            const isOwner = business.created_by === user.email || business.owner_email === user.email;
            if (!isOwner && user.role !== 'admin') {
                return Response.json({ error: 'Forbidden' }, { status: 403 });
            }
            businesses = [business];
        } else {
            businesses = await base44.asServiceRole.entities.Business.filter({ owner_email: user.email });
        }

        // עדכון רשימות IP ו-fingerprint (ללא כפילויות, מקסימום 10 ערכים)
        for (const business of businesses.slice(0, 50)) {
            const currentIps = business.owner_ips || [];
            const currentFingerprints = business.owner_fingerprints || [];
            const addIp = ip !== 'unknown' && !currentIps.includes(ip);
            const addFingerprint = !!fingerprint && !currentFingerprints.includes(fingerprint);
            if (!addIp && !addFingerprint) continue;

            await base44.asServiceRole.entities.Business.update(business.id, {
                owner_ips: addIp ? [...currentIps, ip].slice(-10) : currentIps,
                owner_fingerprints: addFingerprint ? [...currentFingerprints, fingerprint].slice(-10) : currentFingerprints
            });
        }

        return Response.json({ success: true });
    } catch (error) {
        console.error('recordOwnerIdentity error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});