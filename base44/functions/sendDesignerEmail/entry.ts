import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { createMimeMessage } from 'npm:mimetext@3.0.19';
import { resolveConnectorIdForUser } from '../../shared/gmailConnectorGroups.ts';
import { createOpenToken, pixelHtmlForToken, injectPixel, linkSourceId, wrapLinksForTracking } from '../../shared/emailTracking.ts';
import { brandSignatureLine } from '../../shared/emailTemplate.ts';

// מאמת כתובת מייל
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const validate = (arr) => Array.isArray(arr) ? arr.filter((e) => typeof e === 'string' && EMAIL_RE.test(e.trim())) : [];
const stripHtml = (html) => (html || '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// עוטף את תוכן המייל במארז RTL אם אין כבר dir בשורש
const wrapRtl = (html) => {
    const inner = (html || '').trim();
    if (/<html[\s>]/i.test(inner)) return inner; // כבר מארז מלא
    return `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body dir="rtl" style="direction:rtl;text-align:right;margin:0;padding:0;background:#f4f4f4;font-family:Arial,'Assistant',sans-serif;"><div dir="rtl" style="direction:rtl;text-align:right;">${inner}</div></body></html>`;
};

// בונה ושולח MIME בודד לנמען יחיד
async function sendSingleMime(accessToken, senderEmail, senderName, recipient, subject, plainText, htmlContent, extraHeaders) {
    const msg = createMimeMessage();
    msg.setSender({ name: senderName, addr: senderEmail });
    msg.setRecipient([recipient]);
    msg.setSubject(subject);
    msg.addMessage({ contentType: 'text/plain', data: plainText });
    msg.addMessage({ contentType: 'text/html', data: htmlContent });

    let raw = msg.asRaw();
    raw = raw.replace('Content-Transfer-Encoding: 7bit', 'Content-Transfer-Encoding: 8bit');

    const headers = [...(extraHeaders || []), `Reply-To: <${senderEmail}>`];
    raw = raw.replace(/(\r?\n\r?\n)/, '\n' + headers.join('\n') + '$1');

    const bytes = new TextEncoder().encode(raw);
    let binStr = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
        binStr += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    const rawMessage = btoa(binStr).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw: rawMessage })
    });

    if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        const errMsg = err.error?.message || 'שגיאת Gmail API';
        return { ok: false, error: errMsg, insufficientScopes: /insufficient authentication scopes/i.test(errMsg) };
    }
    const data = await response.json();
    return { ok: true, messageId: data.id };
}

export default async function (req) {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await req.json();
        const { to, cc, bcc, subject, html, is_test, template_id } = body || {};

        if (!subject || !html) {
            return Response.json({ error: 'חסר נושא או תוכן מייל' }, { status: 400 });
        }

        // חיבור Gmail האישי של המשתמש (אותו מנגנון קיים — App-User Connector)
        const connectorId = await resolveConnectorIdForUser(base44, user.email);
        let accessToken, connectionConfig;
        try {
            const conn = await base44.asServiceRole.connectors.getCurrentAppUserConnection(connectorId);
            accessToken = conn.accessToken;
            connectionConfig = conn.connectionConfig;
        } catch (e) {
            return Response.json({ success: false, status: 'not_connected', error: 'Gmail אינו מחובר' }, { status: 400 });
        }
        if (!accessToken) {
            return Response.json({ success: false, status: 'not_connected', error: 'Gmail אינו מחובר' }, { status: 400 });
        }

        const senderEmail = connectionConfig?.email || user.email;
        const senderName = user.full_name || 'פרסום המונים';

        // תיקוף נמענים
        const toArr = is_test ? [senderEmail] : validate(to);
        const ccArr = is_test ? [] : validate(cc);
        const bccArr = is_test ? [] : validate(bcc);
        const allRecip = [...toArr, ...ccArr, ...bccArr];
        if (allRecip.length === 0) {
            return Response.json({ success: false, error: 'לא הוזנו כתובות מייל תקינות' }, { status: 400 });
        }
        if (!is_test) {
            const invalid = [...(to || []).filter((e) => !EMAIL_RE.test(String(e).trim()))];
            if (invalid.length > 0) {
                return Response.json({ success: false, error: 'כתובות לא תקינות: ' + invalid.join(', ') }, { status: 400 });
            }
        }

        // הזרקת חתימת מערכת קבועה בתחתית המייל (לפני </body>) — מצורפת אוטומטית,
        // אינה ניתנת להסרה, והקישור שבה נספר במעקב הקליקים כמו שאר הקישורים.
        const baseHtml = wrapRtl(html).replace(/<\/body>/i, brandSignatureLine() + '</body>');
        const plainText = stripHtml(html);

        // יצירת טוקן פתיחה ייחודי לכל נמען עיקרי (למעקב פרטני לפי כתובת מייל מלאה)
        const tokens = [];
        for (const recip of toArr) {
            const token = await createOpenToken(base44, 'sent_email', recip, user.email, null);
            tokens.push(token);
        }

        // שליחת MIME נפרד לכל נמען עיקרי — כל אחד מקבל פיקסל אישי משלו.
        // כותרות Cc/Bcc מוזרקות רק לשליחה הראשונה כדי שנמעני עותק יקבלו עותק אחד בלבד.
        let lastMessageId = null;
        let firstError = null;
        let firstErrorScopes = false;
        for (let i = 0; i < toArr.length; i++) {
            const recip = toArr[i];
            const perHtml = wrapLinksForTracking(injectPixel(baseHtml, pixelHtmlForToken(tokens[i])), tokens[i]);
            const extraHeaders = [];
            if (i === 0) {
                if (ccArr.length) extraHeaders.push('Cc: ' + ccArr.join(', '));
                if (bccArr.length) extraHeaders.push('Bcc: ' + bccArr.join(', '));
            }
            const res = await sendSingleMime(accessToken, senderEmail, senderName, recip, subject, plainText, perHtml, extraHeaders);
            if (!res.ok) {
                if (!firstError) { firstError = res.error; firstErrorScopes = !!res.insufficientScopes; }
            } else if (!lastMessageId) {
                lastMessageId = res.messageId;
            }
        }

        // אם כל השליחות נכשלו — שמירת רשומה עם שגיאה
        if (firstError && !lastMessageId) {
            try {
                await base44.entities.SentEmail.create({
                    recipients: toArr,
                    cc: ccArr,
                    bcc: bccArr,
                    subject,
                    html_content: baseHtml,
                    template_id: template_id || null,
                    gmail_message_id: null,
                    status: 'error',
                    error_message: firstError,
                    sent_at: new Date().toISOString(),
                });
            } catch (e) {}
            return Response.json({ success: false, status: firstErrorScopes ? 'insufficient_scopes' : 'error', error: firstError }, { status: 500 });
        }

        // שמירת רשומת SentEmail אחת (עם כל הנמענים) וקישור כל הטוקנים אליה
        try {
            const sentRec = await base44.entities.SentEmail.create({
                recipients: toArr,
                cc: ccArr,
                bcc: bccArr,
                subject,
                html_content: baseHtml,
                template_id: template_id || null,
                gmail_message_id: lastMessageId || null,
                status: is_test ? 'test' : 'sent',
                error_message: firstError || null,
                sent_at: new Date().toISOString(),
            });
            for (const token of tokens) {
                await linkSourceId(base44, token, sentRec.id);
            }
        } catch (e) {
            console.error('Failed to save SentEmail:', e);
        }

        return Response.json({ success: true, status: is_test ? 'test' : 'sent', messageId: lastMessageId, sender: senderEmail, to: toArr });
    } catch (error) {
        console.error('sendDesignerEmail error:', error);
        return Response.json({ success: false, status: 'error', error: error.message }, { status: 500 });
    }
}