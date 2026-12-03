import { createClientFromRequest } from 'npm:@base44/sdk@0.8.41';
import { escapeHtml } from '../../shared/escapeHtml.ts';
import { emailShell, kicker, h1, h2, button, infoBox, card } from '../../shared/mchadashEmail.ts';

/**
 * פעולה ממוקדת לטפסי "צור קשר" ציבוריים (אתר, דף עסק, דף נחיתה).
 * הנמענים נקבעים בצד השרת בלבד (רשימת מנהלים) — לא ניתן להשתמש בה כרליי לכתובת שרירותית.
 */
const FALLBACK_ADMIN_EMAILS = ['g504155003@gmail.com', 'chevije.ga@gmail.com'];
const APP_URL = 'https://pirsum-hamonim.com';

export default async function(req: Request): Promise<Response> {
    try {
        const base44 = createClientFromRequest(req);
        const { source, business_name, sender_name, sender_email, message } = await req.json().catch(() => ({}));

        if (!sender_name || !sender_email || !message) {
            return Response.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // escape של קלט המשתמש למניעת הזרקת HTML במיילים למנהלים
        const safeName = escapeHtml(sender_name);
        const safeEmail = escapeHtml(sender_email);
        const safeMessage = escapeHtml(message).replace(/\n/g, '<br>');
        const safeBusinessName = escapeHtml(business_name || '');

        // הנמענים נקבעים בשרת בלבד
        let recipients: string[] = [];
        if (source === 'site') {
            recipients = ['g504155003@gmail.com', 'info@pirsum-hamonim.com'];
        } else {
            const recs = await base44.asServiceRole.entities.AdminNotificationRecipient.filter({});
            recipients = (recs || [])
                .filter(r => r.is_active !== false && r.email)
                .map(r => String(r.email).trim())
                .filter(Boolean);
            if (recipients.length === 0) recipients = FALLBACK_ADMIN_EMAILS;
        }

        let subject: string;
        let html: string;
        let fromName: string;
        let rawHtml = false;

        if (source === 'site') {
            subject = `פנייה חדשה מאתר "מ׳חדש" מאת: ${safeName}`;
            fromName = 'טופס צור קשר (מ׳חדש)';
            rawHtml = true;
            // raw_html=true → נשלח כמות שהוא, לכן המעטפת המלאה נבנית כאן
            html = emailShell({
                title: subject,
                hideAutomatedMessage: true,
                body: [
                    kicker('טופס צור קשר'),
                    h1('פנייה חדשה התקבלה דרך טופס צור הקשר'),
                    infoBox([
                        ['שם הפונה', safeName],
                        ['דוא"ל לחזרה', safeEmail],
                    ]),
                    h2('תוכן ההודעה'),
                    card(safeMessage),
                ].join(''),
            });
        } else {
            const sourceLabel = source === 'landing_page' ? 'מתוך דף נחיתה' : 'באתר';
            subject = `הודעה חדשה לעסק "${safeBusinessName}" מאת ${safeName}`;
            fromName = 'מערכת התראות';
            // גוף בלבד — sendEmailViaResend עוטף אותו במעטפת מ׳חדש
            html = [
                kicker('מערכת התראות'),
                h1(`התקבלה הודעה חדשה ${sourceLabel}`),
                infoBox([
                    ['מאת', `${safeName} (${safeEmail})`],
                    ['אל עסק', safeBusinessName],
                ]),
                h2('תוכן ההודעה'),
                card(safeMessage),
                button(`${APP_URL}/Admin`, 'לחץ כאן לניהול הודעות'),
            ].join('');
        }

        let sent = 0;
        for (const to of recipients) {
            try {
                const res = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                    to,
                    subject,
                    html,
                    from_name: fromName,
                    reply_to: String(sender_email).replace(/[\r\n]/g, ''),
                    raw_html: rawHtml
                });
                if (res?.data?.success || res?.success) sent++;
            } catch (err) {
                console.error(`Failed to notify ${to}:`, err);
            }
        }

        return Response.json({ success: true, sent, total: recipients.length });
    } catch (error) {
        console.error('notifyContactMessage error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}