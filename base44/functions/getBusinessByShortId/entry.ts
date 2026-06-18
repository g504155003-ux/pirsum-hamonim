/**
 * getBusinessByShortId
 * מקבל shortId (6 תווים ראשונים של ID) ומחזיר את העסק התואם.
 * מחפש בכל העסקים (פעילים ולא פעילים) לפי prefix של ID.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
    const base44 = createClientFromRequest(req);
    try {
        const { short_id } = await req.json().catch(() => ({}));
        if (!short_id || (short_id.length !== 8 && short_id.length !== 6)) {
            return Response.json({ error: 'short_id חסר או לא תקין' }, { status: 400 });
        }

        // שלב 1: חיפוש בכל העסקים (ללא סינון is_active) בעמודים
        let page = 0;
        const pageSize = 500;
        let match = null;

        while (!match) {
            const batch = await base44.asServiceRole.entities.Business.list(
                null, pageSize, page * pageSize
            );
            if (!batch || batch.length === 0) break;

            match = batch.find(b => b.id && b.id.startsWith(short_id));
            if (batch.length < pageSize) break; // עמוד אחרון
            page++;
        }

        if (!match) return Response.json({ error: 'לא נמצא' }, { status: 404 });
        return Response.json({ business: match });

    } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
    }
});