import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// שדות ציבוריים בלבד — ללא מידע רגיש
const PUBLIC_FIELDS = [
    'id',
    'created_date',
    'updated_date',
    'name',
    'description',
    'detailed_description',
    'locations',
    'addresses',
    'categories',
    'main_category',
    'image_urls',
    'temporary_image_url',
    'temporary_image_expiry_date',
    'pdf_files',
    'website_url',
    'phone_numbers',
    'accept_contact_from_website',
    'view_count',
    'total_recipients_sent',
    'is_active',
    'opening_hours',
    'seo_title',
    'seo_description',
    'keywords',
    'payment_plan',
    'payment_status',
    'payment_months',
    'payment_date',
    'admin_boost_rank',
    'banner_type',
];

function pickPublicFields(business) {
    const result = {};
    PUBLIC_FIELDS.forEach(field => {
        if (field in business) {
            result[field] = business[field];
        }
    });
    return result;
}

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);

        // שליפה בסמכות שירות — ללא תלות בהרשאות משתמש
        const businesses = await base44.asServiceRole.entities.Business.filter(
            { is_active: true },
            undefined,
            1000
        );

        const publicBusinesses = businesses.map(pickPublicFields);

        return Response.json({ businesses: publicBusinesses });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});