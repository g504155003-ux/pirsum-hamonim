import { createClientFromRequest } from 'npm:@base44/sdk@0.8.21';

Deno.serve(async (req) => {
    try {
        // Resend webhooks don't carry user auth — use service role
        const base44 = createClientFromRequest(req);

        // Verify Resend webhook signature
        const webhookSecret = Deno.env.get('RESEND_WEBHOOK_SECRET');
        if (webhookSecret) {
            const svixId = req.headers.get('svix-id');
            const svixTimestamp = req.headers.get('svix-timestamp');
            const svixSignature = req.headers.get('svix-signature');

            if (!svixId || !svixTimestamp || !svixSignature) {
                return Response.json({ error: 'Missing svix headers' }, { status: 400 });
            }

            const body = await req.text();
            const signedContent = `${svixId}.${svixTimestamp}.${body}`;

            // Decode the secret (remove whsec_ prefix and base64 decode)
            const secretBytes = Uint8Array.from(atob(webhookSecret.replace('whsec_', '')), c => c.charCodeAt(0));
            const key = await crypto.subtle.importKey('raw', secretBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
            const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedContent));
            const computedSig = 'v1,' + btoa(String.fromCharCode(...new Uint8Array(signature)));

            const expectedSigs = svixSignature.split(' ');
            const isValid = expectedSigs.some(s => s === computedSig);
            if (!isValid) {
                return Response.json({ error: 'Invalid signature' }, { status: 401 });
            }

            var payload = JSON.parse(body);
        } else {
            var payload = await req.json();
        }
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