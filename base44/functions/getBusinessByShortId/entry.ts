/**
 * getBusinessByShortId
 * מקבל shortId (6 תווים ראשונים של ID) ומחזיר את העסק התואם.
 * מחזיר שדות ציבוריים בלבד — ללא מידע רגיש.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

const PUBLIC_FIELDS = [
    'id','created_date','updated_date','name','description','detailed_description',
    'locations','addresses','categories','main_category','image_urls',
    'temporary_image_url','temporary_image_expiry_date','pdf_files','website_url',
    'phone_numbers','accept_contact_from_website','view_count','total_recipients_sent',
    'is_active','is_draft','opening_hours','seo_title','seo_description','keywords',
    'payment_plan','payment_status','payment_months','payment_date','admin_boost_rank',
    'banner_type','has_pending_changes','pending_changes','referral_source',
];

function pickPublicFields(business) {
    const result = {};
    PUBLIC_FIELDS.forEach(field => {
        if (field in business) result[field] = business[field];
    });
    return result;
}

Deno.serve(async (req) => {
    const base44 = createClientFromRequest(req);
    try {
        const { short_id } = await req.json().catch(() => ({}));
        if (!short_id || short_id.length !== 6) {
            return Response.json({ error: 'short_id חסר או לא תקין' }, { status: 400 });
        }

        let page = 0;
        const pageSize = 500;
        let match = null;

        while (!match) {
            const batch = await base44.asServiceRole.entities.Business.list(
                null, pageSize, page * pageSize
            );
            if (!batch || batch.length === 0) break;

            match = batch.find(b => b.id && b.id.startsWith(short_id));
            if (batch.length < pageSize) break;
            page++;
        }

        if (!match) return Response.json({ error: 'לא נמצא' }, { status: 404 });
        return Response.json({ business: pickPublicFields(match) });

    } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
    }
});