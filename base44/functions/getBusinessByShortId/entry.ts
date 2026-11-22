/**
 * getBusinessByShortId
 * מקבל shortId (6/8 תווים ראשונים של ID) ומחזיר את העסק התואם.
 * מחזיר אך ורק שדות ציבוריים — פרטי בעל העסק, רשימות נמענים, טוקנים ונתוני
 * תשלום/אימות אינם נשלחים לדפדפן. דף העסק צריך רק את הפרטים הציבוריים.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// רשימת השדות הציבוריים המוחזרים לדף העסק
const PUBLIC_FIELDS = [
    'id',
    'name',
    'description',
    'detailed_description',
    'business_video_url',
    'locations',
    'addresses',
    'categories',
    'main_category',
    'sub_category',
    'image_urls',
    'temporary_image_url',
    'temporary_image_expiry_date',
    'pdf_files',
    'website_url',
    'phone_numbers',
    'accept_contact_from_website',
    'view_count',
    'is_active',
    'payment_plan',
    'promotion_points',
    'opening_hours',
    'seo_title',
    'seo_description',
    'keywords',
    'is_landing_page_active',
    'landing_page_config',
    'created_date'
];

function pickPublic(business: any) {
    const result: Record<string, any> = {};
    for (const key of PUBLIC_FIELDS) {
        if (business[key] !== undefined) result[key] = business[key];
    }
    return result;
}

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
        return Response.json({ business: pickPublic(match) });

    } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
    }
});