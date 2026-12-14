import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

// מחזירה לציבור המלצות מאושרות בלבד, בלי שום כתובת מייל או נתוני זיהוי.
const PUBLIC_FIELDS = [
    'id', 'business_id', 'business_name', 'display_name', 'rating', 'comment', 'created_date',
    'allow_messages', 'admin_approved', 'business_owner_approved',
];

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json().catch(() => ({}));
        const user = await base44.auth.me().catch(() => null);
        const myEmail = String(user?.email || '').toLowerCase();

        const query: Record<string, unknown> = { admin_approved: true };
        if (body.both_approved) query.business_owner_approved = true;
        if (typeof body.business_id === 'string') {
            query.business_id = body.business_id;
        } else if (Array.isArray(body.business_ids)) {
            query.business_id = { $in: body.business_ids.filter((id: unknown) => typeof id === 'string').slice(0, 500) };
        }
        const limit = Math.min(Math.max(Number(body.limit) || 5000, 1), 5000);

        const records = await base44.asServiceRole.entities.Recommendation.filter(query, '-created_date', limit);
        const recommendations = (records || []).map((r: any) => ({
            ...Object.fromEntries(PUBLIC_FIELDS.map((k) => [k, r[k]])),
            is_mine: !!myEmail && String(r.user_email || '').toLowerCase() === myEmail,
        }));

        return Response.json({ recommendations });
    } catch (error) {
        console.error('getPublicRecommendations error:', error);
        return Response.json({ error: 'failed' }, { status: 500 });
    }
});
