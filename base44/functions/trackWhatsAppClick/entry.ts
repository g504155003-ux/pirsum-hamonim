import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// פונקציה למעקב אחר לחיצות ייחודיות על קישורי WhatsApp
// מקבלת shortId (8 תווים ראשונים של מזהה העסק) ו-fingerprint
// אם הנמען חדש — מקדם את העסק בנקודה אחת (כמו הזנת מייל נוסף)

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json().catch(() => ({}));
        const { shortId, fingerprint } = body || {};

        if (!shortId) {
            return Response.json({ error: 'Missing shortId' }, { status: 400 });
        }

        // חיפוש העסק לפי short ID (prefix match)
        let page = 0;
        const pageSize = 500;
        let business = null;

        while (!business) {
            const batch = await base44.asServiceRole.entities.Business.list(
                null, pageSize, page * pageSize
            );
            if (!batch || batch.length === 0) break;
            business = batch.find(b => b.id && b.id.startsWith(shortId));
            if (batch.length < pageSize) break;
            page++;
        }

        if (!business) {
            return Response.json({ error: 'Business not found' }, { status: 404 });
        }

        // קבלת IP מה-headers
        const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
            || req.headers.get('x-real-ip')
            || null;

        const userAgent = req.headers.get('user-agent') || 'unknown';

        // מזהה ייחודי ללחיצה — fingerprint אם קיים, אחרת IP
        const clickIdentifier = fingerprint || (ip ? `ip_${ip}` : 'unknown');

        // בדיקה: האם זה בעל העסק? (אם כן — לא סופרים)
        const isOwner = (fingerprint && (business.owner_fingerprints || []).includes(fingerprint))
            || (ip && (business.owner_ips || []).includes(ip));

        if (isOwner) {
            return Response.json({ counted: false, reason: 'owner' });
        }

        // בדיקה: האם הנמען הזה כבר לחץ על קישור ה-WhatsApp של העסק?
        const existingClicks = await base44.asServiceRole.entities.WhatsAppClick.filter({
            business_id: business.id,
            fingerprint: clickIdentifier
        });

        if (existingClicks && existingClicks.length > 0) {
            return Response.json({ counted: false, reason: 'duplicate' });
        }

        // נמען חדש — רישום הלחיצה
        await base44.asServiceRole.entities.WhatsAppClick.create({
            business_id: business.id,
            fingerprint: clickIdentifier,
            ip: ip || 'unknown',
            user_agent: userAgent,
            clicked_at: new Date().toISOString()
        });

        // קידום העסק בנקודה אחת — כמו הזנת מייל נוסף
        const now = new Date();
        const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

        const newRecipientsHistory = [...(business.recipients_history || []), {
            email: `wa_${clickIdentifier.slice(0, 16)}`,
            sent_date: now.toISOString(),
            month: monthKey,
            type: 'promotion'
        }];

        await base44.asServiceRole.entities.Business.update(business.id, {
            total_recipients_sent: (business.total_recipients_sent || 0) + 1,
            current_month_recipients_count: (business.current_month_recipients_count || 0) + 1,
            recipients_history: newRecipientsHistory
        });

        return Response.json({ counted: true });
    } catch (error) {
        console.error('trackWhatsAppClick error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});