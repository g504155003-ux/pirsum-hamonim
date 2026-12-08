import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { verifyPromoExtend } from '../../shared/promoExtendToken.ts';

/**
 * הארכת מבצע מקישור חתום במייל (ללא התחברות). משנה רק את תאריך התפוגה של המבצע הקיים,
 * בדיוק כמו בורר ההארכה באזור האישי: היום + מספר הימים, עד 23:59:59 (שעון ישראל).
 */
const TZ = 'Asia/Jerusalem';

function tzOffsetMinutes(date: Date): number {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const p: Record<string, string> = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute, +p.second);
    return Math.round((asUtc - date.getTime()) / 60000);
}

function endOfDayIsrael(daysAhead: number): Date {
    const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date()).split('-').map(Number);
    const target = new Date(Date.UTC(y, m - 1, d + daysAhead, 23, 59, 59));
    return new Date(target.getTime() - tzOffsetMinutes(target) * 60000);
}

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json().catch(() => ({}));
        const businessId = String(body.b || '');
        const days = Number(body.d);
        const exp = Number(body.e);
        const status = await verifyPromoExtend(businessId, days, exp, String(body.s || ''));
        if (status !== 'ok') return Response.json({ success: false, error: status });

        const found = await base44.asServiceRole.entities.Business.filter({ id: businessId });
        const business = found[0];
        if (!business) return Response.json({ success: false, error: 'invalid' });
        if (!business.temporary_image_url) return Response.json({ success: false, error: 'no_promo', business_name: business.name });

        const expiry = endOfDayIsrael(days);
        await base44.asServiceRole.entities.Business.update(business.id, {
            temporary_image_expiry_date: expiry.toISOString()
        });
        return Response.json({ success: true, business_id: business.id, business_name: business.name, days, expiry: expiry.toISOString() });
    } catch (error) {
        console.error('extendPromoByToken error:', error);
        return Response.json({ success: false, error: 'server' }, { status: 500 });
    }
});
