import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Fetch businesses where the user is the owner
        const businesses = await base44.entities.Business.filter({ owner_email: user.email }, '-created_date');

        // Map to lightweight objects, excluding heavy fields like recipients_history, detailed_description, pdf_files
        const lightBusinesses = businesses.map(b => ({
            id: b.id,
            name: b.name,
            is_active: b.is_active,
            current_month_start_date: b.current_month_start_date,
            current_month_recipients_count: b.current_month_recipients_count,
            total_recipients_sent: b.total_recipients_sent,
            saved_recipients_for_next_month: b.saved_recipients_for_next_month,
            locations: b.locations,
            image_urls: b.image_urls ? b.image_urls.slice(0, 1) : [], // Only keep the first image for the thumbnail
            created_date: b.created_date,
            has_pending_changes: b.has_pending_changes,
            pending_changes: null, // Don't send pending changes data (can be large)
            recipients_history: [], // Empty array to avoid sending huge history
            detailed_description: '', // Empty description
            pdf_files: [] // Empty files
        }));

        return Response.json(lightBusinesses);
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});