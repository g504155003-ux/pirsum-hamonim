import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// שדות שבעל עסק רגיל מורשה לעדכן (whitelist).
// כל שדה אחר (is_active, payment_*, total_recipients_sent, recipients_history,
// admin_approved, email_verified, וכו') נחסם בצד השרת.
const ALLOWED_OWNER_FIELDS = new Set([
    'communities',
    'name',
    'description',
    'detailed_description',
    'locations',
    'addresses',
    'categories',
    'main_category',
    'sub_category',
    'image_urls',
    'hidden_image_urls',
    'temporary_image_url',
    'temporary_image_expiry_date',
    'temporary_image_hidden',
    'pdf_files',
    'website_url',
    'phone_numbers',
    'accept_contact_from_website',
    'opening_hours',
    'seo_title',
    'seo_description',
    'keywords',
    'referral_source',
    'business_video_url',
    // דף העסק החדש (תבניות מ'חדש)
    'logo_url',
    'founded_year',
    'public_email',
    'business_type',
    'page_template',
    'audience_points',
    'advantages',
    'process_steps',
    'pdf_details',
    // ניהול pending changes – מותר לבעל עסק להגיש שינויים ממתינים לעסק פעיל
    'has_pending_changes',
    'pending_changes',
]);

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json().catch(() => ({}));
        const { businessId, data } = body || {};

        if (!businessId || !data || typeof data !== 'object') {
            return Response.json({ error: 'Missing businessId or data' }, { status: 400 });
        }

        // טוען את העסק דרך service role כדי לבדוק בעלות
        const business = await base44.asServiceRole.entities.Business.get(businessId);
        if (!business) {
            return Response.json({ error: 'Business not found' }, { status: 404 });
        }

        const isAdmin = user.role === 'admin';
        const isOwner = business.created_by === user.email || business.owner_email === user.email;

        if (!isAdmin && !isOwner) {
            return Response.json({ error: 'Forbidden — not the business owner' }, { status: 403 });
        }

        // סינון השדות: רק שדות מותרים יעברו
        const safeData = {};
        for (const [key, value] of Object.entries(data)) {
            if (isAdmin || ALLOWED_OWNER_FIELDS.has(key)) {
                safeData[key] = value;
            }
        }

        if (Object.keys(safeData).length === 0) {
            return Response.json({ error: 'No allowed fields to update' }, { status: 400 });
        }

        const updated = await base44.asServiceRole.entities.Business.update(businessId, safeData);
        return Response.json(updated);
    } catch (error) {
        console.error('updateOwnBusiness error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});