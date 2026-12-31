import { createClientFromRequest } from 'npm:@base44/sdk@0.8.41';
import { escapeHtml } from '../../shared/escapeHtml.ts';

/**
 * פעולה ממוקדת לטופס "צור קשר" הכללי של האתר.
 * הנמענים נקבעים בצד השרת בלבד (רשימת מנהלים) — לא ניתן להשתמש בה כרליי לכתובת שרירותית.
 */

export default async function(req: Request): Promise<Response> {
    try {
        const base44 = createClientFromRequest(req);
        const { source, sender_name, sender_email, message } = await req.json().catch(() => ({}));

        // הודעות לעסקים: ההתראה למנהלים נשלחת מהשרת יחד עם ההודעה (submitPublicBusinessAction).
        // קריאות ישנות מדפדפנים פתוחים מתקבלות בלי לשלוח התראה כפולה.
        if (source !== 'site') {
            return Response.json({ success: true, sent: 0, total: 0 });
        }

        if (!sender_name || !sender_email || !message) {
            return Response.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // escape של קלט המשתמש למניעת הזרקת HTML במיילים למנהלים
        const safeName = escapeHtml(sender_name);
        const safeEmail = escapeHtml(sender_email);
        const safeMessage = escapeHtml(message).replace(/\n/g, '<br>');

        // הנמענים נקבעים בשרת בלבד
        const recipients = ['g504155003@gmail.com', 'info@pirsum-hamonim.com'];
        const subject = `פנייה חדשה מאתר "פרסום המונים" מאת: ${safeName}`;
        const fromName = 'טופס צור קשר (פרסום המונים)';
        const html = `
            <div dir="rtl">
                <h3>פנייה חדשה התקבלה דרך טופס צור הקשר:</h3>
                <p><strong>שם הפונה:</strong> ${safeName}</p>
                <p><strong>דוא"ל לחזרה:</strong> ${safeEmail}</p>
                <hr />
                <p><strong>תוכן ההודעה:</strong></p>
                <p>${safeMessage}</p>
            </div>`;

        let sent = 0;
        for (const to of recipients) {
            try {
                const res = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                    to,
                    subject,
                    html,
                    from_name: fromName,
                    reply_to: String(sender_email).replace(/[\r\n]/g, ''),
                    raw_html: true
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