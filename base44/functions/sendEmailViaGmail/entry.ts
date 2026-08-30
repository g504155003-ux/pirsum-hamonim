import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { createMimeMessage } from 'npm:mimetext@3.0.19';
import { generateEmailTemplate } from '../../shared/emailTemplate.ts';
import { resolveConnectorIdForUser } from '../../shared/gmailConnectorGroups.ts';
import { createOpenToken, pixelHtmlForToken, injectPixel, linkSourceId, wrapLinksForTracking } from '../../shared/emailTracking.ts';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

        const { to, subject, html, from_name, reply_to, hide_automated_message, raw_html, business_id, business_name, email_type, tracking } = await req.json();

        if (!to || !subject || !html) {
            return Response.json({ error: 'Missing required parameters' }, { status: 400 });
        }

        // Check unsubscribe list
        const unsubscribed = await base44.asServiceRole.entities.UnsubscribeList.filter({ email: to });
        if (unsubscribed.length > 0) {
            return Response.json({ success: false, status: 'unsubscribed', messageId: null, to });
        }

        // Get the business owner's own Gmail connection
        const connectorId = await resolveConnectorIdForUser(base44, user.email);
        const { accessToken, connectionConfig } = await base44.asServiceRole.connectors.getCurrentAppUserConnection(connectorId);

        const senderEmail = connectionConfig?.email || user.email;

        // Build MIME message using mimetext (handles RFC 2047 encoding for Hebrew/emoji subjects)
        const msg = createMimeMessage();
        msg.setSender({ name: from_name || 'פרסום המונים', addr: senderEmail });
        msg.setRecipient(to);
        msg.setSubject(subject);
        // NOTE: mimetext v3 blocks setHeader('Reply-To', ...) — inject it manually below.
        // אותה תבנית בדיוק כמו בשליחה דרך Resend — רק ללא שורת ההסרה מרשימת התפוצה
        const styledHtml = raw_html
            ? html
            : generateEmailTemplate(html, '', subject, hide_automated_message, false);
        // מעקב פתיחות — פיקסל תחקור
        let trackingToken = null;
        let finalHtml = styledHtml;
        const trk = tracking || null;
        if (trk && trk.source_type && trk.owner_email) {
            try {
                trackingToken = await createOpenToken(base44, trk.source_type, to, trk.owner_email, trk.business_id || null);
                if (trk.source_id) await linkSourceId(base44, trackingToken, trk.source_id);
                finalHtml = wrapLinksForTracking(injectPixel(styledHtml, pixelHtmlForToken(trackingToken)), trackingToken);
            } catch (e) { console.error('tracking pixel setup failed:', e); }
        }
        msg.addMessage({ contentType: 'text/html', data: finalHtml });

        let raw = msg.asRaw();
        // Body may contain UTF-8 Hebrew; mimetext declares 7bit, switch to 8bit so Gmail treats it as UTF-8.
        raw = raw.replace('Content-Transfer-Encoding: 7bit', 'Content-Transfer-Encoding: 8bit');
        // Inject Reply-To header before the header/body separator (mimetext reserves Reply-To).
        const replyToAddr = reply_to || senderEmail;
        if (replyToAddr) {
            raw = raw.replace(/(\r?\n\r?\n)/, `\nReply-To: <${replyToAddr}>$1`);
        }
        // base64url-encode the UTF-8 bytes (btoa alone fails on non-Latin1 Hebrew bytes).
        const bytes = new TextEncoder().encode(raw);
        let binStr = '';
        const chunkSize = 0x8000;
        for (let i = 0; i < bytes.length; i += chunkSize) {
            binStr += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
        }
        const rawMessage = btoa(binStr)
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');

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
            const errMsg = err.error?.message || 'Gmail API error';
            const isScopeError = /insufficient authentication scopes/i.test(errMsg);
            return Response.json(
                { success: false, status: isScopeError ? 'insufficient_scopes' : 'error', error: errMsg },
                { status: isScopeError ? 403 : 500 }
            );
        }

        const data = await response.json();

        // רישום המייל ביומן התקשורת (AdminEmail) דרך asServiceRole — כדי שיופיע בלוח הבקרה הניהולי
        // גם מיילים שנשלחו מה-Gmail הפרטי של בעל העסק. תוכן ה-HTML המדויק שנשלח נשמר לתצוגת "פרטים מלאים".
        let adminRecId = null;
        try {
            if (business_id && email_type) {
                adminRecId = (await base44.asServiceRole.entities.AdminEmail.create({
                    business_id,
                    business_name: business_name || null,
                    to_email: to,
                    subject,
                    email_type,
                    send_method: 'gmail',
                    html_body: styledHtml,
                    from_name: from_name || null,
                    reply_to: reply_to || senderEmail || null,
                    resend_email_id: data.id || null,
                    sent_at: new Date().toISOString(),
                }))?.id || null;
            }
            if (trackingToken && adminRecId && !(tracking && tracking.source_id)) {
                await linkSourceId(base44, trackingToken, adminRecId);
            }
        } catch (logErr) {
            console.error('Failed to log Gmail email to AdminEmail:', logErr);
        }

        return Response.json({ success: true, status: 'sent', messageId: data.id, to });

    } catch (error) {
        console.error('sendEmailViaGmail error:', error);
        // If no connection found, return a specific error
        if (error.message?.includes('connection') || error.message?.includes('connector')) {
            return Response.json({ success: false, status: 'not_connected', error: 'Gmail not connected' }, { status: 400 });
        }
        return Response.json({ success: false, status: 'error', error: error.message }, { status: 500 });
    }
});