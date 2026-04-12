import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const CONNECTOR_ID = '69db99c0c85742b338b6e259';

function buildMimeMessage({ from, to, subject, htmlBody, replyTo }) {
    const boundary = `boundary_${Date.now()}`;
    const lines = [
        `From: ${from}`,
        `To: ${to}`,
        `Subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`,
        `MIME-Version: 1.0`,
        `Content-Type: multipart/alternative; boundary="${boundary}"`,
        replyTo ? `Reply-To: ${replyTo}` : null,
        '',
        `--${boundary}`,
        `Content-Type: text/html; charset=UTF-8`,
        `Content-Transfer-Encoding: base64`,
        '',
        btoa(unescape(encodeURIComponent(htmlBody))),
        '',
        `--${boundary}--`
    ].filter(l => l !== null);

    const raw = lines.join('\r\n');
    return btoa(unescape(encodeURIComponent(raw)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

        const { to, subject, html, from_name, reply_to } = await req.json();

        if (!to || !subject || !html) {
            return Response.json({ error: 'Missing required parameters' }, { status: 400 });
        }

        // Check unsubscribe list
        const unsubscribed = await base44.asServiceRole.entities.UnsubscribeList.filter({ email: to });
        if (unsubscribed.length > 0) {
            return Response.json({ success: false, status: 'unsubscribed', messageId: null, to });
        }

        const { accessToken } = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID);

        const fromAddress = from_name ? `${from_name} <${user.email}>` : user.email;

        const rawMessage = buildMimeMessage({
            from: fromAddress,
            to,
            subject,
            htmlBody: html,
            replyTo: reply_to || user.email
        });

        const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ raw: rawMessage })
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            return Response.json({ success: false, status: 'error', error: err.error?.message || 'Gmail API error' }, { status: 500 });
        }

        const data = await response.json();
        return Response.json({ success: true, status: 'sent', messageId: data.id, to });

    } catch (error) {
        console.error('sendEmailViaGmail error:', error);
        return Response.json({ success: false, status: 'error', error: error.message }, { status: 500 });
    }
});