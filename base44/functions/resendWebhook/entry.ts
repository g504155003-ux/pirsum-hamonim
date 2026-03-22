import { createClientFromRequest } from 'npm:@base44/sdk@0.8.21';

Deno.serve(async (req) => {
    try {
        // Resend webhooks don't carry user auth — use service role
        const base44 = createClientFromRequest(req);

        // Optional: verify Resend webhook signature
        // const RESEND_WEBHOOK_SECRET = Deno.env.get('RESEND_WEBHOOK_SECRET');

        const payload = await req.json();
        const { type, data } = payload;

        // data.email_id is the Resend email ID
        const resendEmailId = data?.email_id;
        if (!resendEmailId) {
            return Response.json({ ok: true, skipped: 'no email_id' });
        }

        // Find the matching AdminEmail record
        const records = await base44.asServiceRole.entities.AdminEmail.filter({ resend_email_id: resendEmailId });
        if (!records || records.length === 0) {
            return Response.json({ ok: true, skipped: 'no matching record' });
        }

        const record = records[0];
        const now = new Date().toISOString();
        const updateData = {};

        if (type === 'email.opened') {
            updateData.opened_at = now;
        } else if (type === 'email.clicked') {
            updateData.clicked_at = now;
            // Also mark as opened if not already
            if (!record.opened_at) updateData.opened_at = now;
        } else if (type === 'email.delivered') {
            updateData.delivered_at = now;
        } else if (type === 'email.bounced' || type === 'email.complained') {
            updateData.bounced_at = now;
        }

        if (Object.keys(updateData).length > 0) {
            await base44.asServiceRole.entities.AdminEmail.update(record.id, updateData);
        }

        return Response.json({ ok: true, type, resendEmailId });

    } catch (error) {
        console.error('Resend webhook error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});