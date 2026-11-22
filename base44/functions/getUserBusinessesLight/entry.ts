import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Fetch businesses by owner_email only — the registered owner of the business.
        // asServiceRole: חלק מהשדות (נמענים, תשלום, מייל בעלים) חסומים לקריאת לקוח,
        // והבעלים מורשה לראותם — הסינון כאן מבטיח שרק העסקים שלו מוחזרים.
        const byOwnerEmail = await base44.asServiceRole.entities.Business.filter({ owner_email: user.email }, '-created_date').catch(() => []);

        const businesses = [...byOwnerEmail]
            .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
            // הצג את כל העסקים — כולל טיוטות בתהליך רישום
            // סנן רק טיוטות אוטומטיות ריקות (ללא שם)
            .filter(b => b.name);

        // Map to lightweight objects, excluding heavy fields like recipients_history, detailed_description, pdf_files
        const lightBusinesses = businesses.map(b => ({
            id: b.id,
            name: b.name,
            is_active: b.is_active,
            is_draft: b.is_draft === true && !b.is_active, // עסק פעיל לעולם אינו טיוטה
            current_month_start_date: b.current_month_start_date,
            current_month_recipients_count: b.current_month_recipients_count,
            total_recipients_sent: b.total_recipients_sent,
            saved_recipients_for_next_month: b.saved_recipients_for_next_month,
            locations: b.locations,
            image_urls: b.image_urls ? b.image_urls.slice(0, 1) : [], // Only keep the first image for the thumbnail
            created_date: b.created_date,
            has_pending_changes: b.has_pending_changes,
            pending_changes: null, // Don't send pending changes data (can be large)
            recipients_history: b.recipients_history || [], // Needed for accurate subscription expiry calculation
            publishing_end_date: b.publishing_end_date, // נדרש לחישוב תוקף פרסום מדויק
            promotion_points: b.promotion_points || [], // נדרש לחישוב נקודות קידום
            payment_plan: b.payment_plan,
            payment_status: b.payment_status,
            payment_date: b.payment_date,
            payment_months: b.payment_months,
            email_verified: b.email_verified,
            categories: b.categories || [],
            main_category: b.main_category || '',
            sub_category: b.sub_category || null,
            detailed_description: '', // Empty description
            pdf_files: [] // Empty files
        }));

        return Response.json(lightBusinesses);
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});