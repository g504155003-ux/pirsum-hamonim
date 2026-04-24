/**
 * getBusinessByShortId
 * מקבל shortId (6 תווים ראשונים של ID) ומחזיר את העסק התואם.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
    const base44 = createClientFromRequest(req);
    try {
        const { short_id } = await req.json().catch(() => ({}));
        if (!short_id || short_id.length !== 6) {
            return Response.json({ error: 'short_id חסר או לא תקין' }, { status: 400 });
        }

        // שליפת כל העסקים הפעילים — סינון לפי prefix בצד השרת
        const all = await base44.asServiceRole.entities.Business.filter(
            { is_active: true }, null, 2000
        );
        const match = all.find(b => b.id && b.id.startsWith(short_id));

        if (!match) return Response.json({ error: 'לא נמצא' }, { status: 404 });
        return Response.json({ business: match });

    } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
    }
});