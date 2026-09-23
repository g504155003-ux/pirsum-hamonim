import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { generateEmailTemplate } from '../../shared/emailTemplate.ts';
import { isSendRestrictedToday } from '../../shared/sendRestrictions.ts';
import { createOpenTokensBulk, pixelHtmlForToken, injectPixel, wrapLinksForTracking } from '../../shared/emailTracking.ts';
import { isServiceIdentity } from '../../shared/authGuards.ts';
import { createNotifPrefsToken } from '../../shared/notifPrefsToken.ts';
import { escapeHtml } from '../../shared/escapeHtml.ts';

const APP_BASE_URL = 'https://pirsum-hamonim.com';

/** גוף המייל של הניוזלטר — כפתור צפייה בגיליון, רשימת העסקים, הצטרפות ושיתוף. */
function buildNewsletterContentHtml(issue: any, items: any[], viewerUrl: string): string {
    const promos = items.filter((i: any) => i.type === 'promo');
    const news = items.filter((i: any) => i.type === 'new');

    const row = (b: any): string => `<tr>
        <td style="padding:12px 0;border-bottom:1px solid #f1f5f9;">
            <div style="font-weight:700;color:#0f172a;font-size:16px;">${escapeHtml(b.name)}</div>
            <a href="${APP_BASE_URL}${b.url}" style="color:#0d9488;font-size:13px;font-weight:600;text-decoration:none;">לעמוד העסק באתר ←</a>
        </td>
    </tr>`;

    const section = (title: string, rows: any[]): string => rows.length === 0 ? '' : `
        <h3 style="font-size:19px;font-weight:800;color:#0f172a;margin:26px 0 8px;">${title} <span style="color:#94a3b8;font-weight:600;font-size:14px;">(${rows.length})</span></h3>
        <table width="100%" cellpadding="0" cellspacing="0" dir="rtl">${rows.map(row).join('')}</table>`;

    const shareText = `🔥 ניוזלטר המבצעים של פרסום המונים – גיליון ${issue.issue_number}\nכל המבצעים של השבוע במקום אחד:\n${viewerUrl}`;

    return `
        <div style="text-align:center;margin-bottom:24px;">
            <div style="font-size:15px;font-weight:700;color:#0d9488;">🔥 ניוזלטר המבצעים · גיליון ${issue.issue_number}</div>
            <h1 style="font-size:27px;font-weight:900;color:#0f172a;margin:8px 0 4px;">${escapeHtml(issue.title)}</h1>
            <div style="color:#94a3b8;font-size:14px;">${escapeHtml(issue.date_text)}</div>
        </div>
        <p style="margin:0 0 22px;text-align:center;">כל המבצעים והעסקים החדשים של השבוע — מרוכזים בגיליון אחד.</p>
        <div style="text-align:center;margin-bottom:28px;">
            <a href="${viewerUrl}" style="display:inline-block;background:#0d9488;color:#ffffff;padding:15px 44px;border-radius:12px;font-weight:800;font-size:18px;text-decoration:none;">צפה בניוזלטר 🎁</a>
        </div>
        ${section('🔥 מבצעי השבוע', promos)}
        ${section('✨ עסקים חדשים באתר', news)}
        <div style="margin-top:28px;padding:20px;background:#f0fdfa;border:1px solid #ccfbf1;border-radius:14px;text-align:center;">
            <p style="margin:0 0 12px;font-weight:700;color:#0f172a;">🎁 רוצה לקבל את הניוזלטר כל שבוע?</p>
            <a href="${viewerUrl}?join=1" style="display:inline-block;background:#0f172a;color:#ffffff;padding:12px 32px;border-radius:10px;font-weight:700;text-decoration:none;">הצטרפות לניוזלטר</a>
        </div>
        <div style="text-align:center;margin-top:18px;">
            <a href="https://wa.me/?text=${encodeURIComponent(shareText)}" style="color:#0d9488;font-weight:700;text-decoration:none;font-size:14px;">📤 העבר לחבר בוואטסאפ</a>
        </div>
    `;
}

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);

        // אבטחה: שליחת הניוזלטר מותרת רק למנהל מחובר או לזהות שירות פנימית.
        const caller = await base44.auth.me().catch(() => null);
        if (!caller || (!isServiceIdentity(caller) && caller.role !== 'admin')) {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }

        const body = await req.json();
        const issueId = String(body?.issue_id || '');
        if (!issueId) {
            return Response.json({ success: false, message: 'חסר מזהה גיליון' }, { status: 400 });
        }

        const issue = await base44.asServiceRole.entities.NewsletterIssue.get(issueId).catch(() => null);
        if (!issue || !issue.pdf_url) {
            return Response.json({ success: false, message: 'הגיליון טרם הופק — יש להפיק את קובץ ה-PDF לפני השליחה' }, { status: 400 });
        }

        // כיבוד ימי איסור שליחה
        const restricted = await isSendRestrictedToday(base44);
        if (restricted) {
            return Response.json({
                success: false,
                restricted: true,
                message: 'היום הוא יום איסור שליחה — ניתן לשלוח את הגיליון ביום המותר הבא',
            });
        }

        // נמענים: מנויי מייל מאומתים ופעילים, למעט כתובות ברשימת ההסרה
        const [subs, unsubs] = await Promise.all([
            base44.asServiceRole.entities.NewsletterSubscriber.filter(
                { subscription_type: 'email', is_verified: true, is_active: true },
                '-created_date',
                1000,
            ).catch(() => []),
            base44.asServiceRole.entities.UnsubscribeList.list('-created_date', 2000).catch(() => []),
        ]);
        const unsubSet = new Set((unsubs || []).map((u: any) => String(u.email || '').toLowerCase()));
        const emails = [...new Set(
            (subs || [])
                .map((s: any) => String(s.email || '').toLowerCase())
                .filter((e: string) => e.includes('@') && !unsubSet.has(e)),
        )];

        if (emails.length === 0) {
            return Response.json({ success: true, sent: 0, total: 0, message: 'אין נמענים מאומתים לשליחה' });
        }

        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
        if (!RESEND_API_KEY) {
            return Response.json({ error: 'RESEND_API_KEY is not configured in app secrets' }, { status: 500 });
        }

        const items = (() => {
            try { return JSON.parse(issue.content_json || '[]') || []; } catch { return []; }
        })();
        const viewerUrl = `${APP_BASE_URL}/newsletter/${issue.id}`;
        const contentHtml = buildNewsletterContentHtml(issue, items, viewerUrl);
        const subject = `🔥 ניוזלטר המבצעים – גיליון ${issue.issue_number}`;

        // טוקן מעקב פתיחות/קליקים ייחודי לכל נמען (bulkCreate)
        const emailToToken = await createOpenTokensBulk(base44, 'admin_email', emails, caller.email, issue.id);

        // בניית המייל הסופי לכל נמען — פיקסל מעקב אישי + קישור להסרה חתום
        const messages: any[] = [];
        for (const email of emails) {
            const notifToken = await createNotifPrefsToken(email);
            const unsubscribeUrl = `${APP_BASE_URL}/unsubscribe?email=${encodeURIComponent(email)}&t=${encodeURIComponent(notifToken)}`;
            const styledHtml = generateEmailTemplate(contentHtml, unsubscribeUrl, subject);
            const token = emailToToken[email];
            const finalHtml = wrapLinksForTracking(injectPixel(styledHtml, pixelHtmlForToken(token)), token);
            messages.push({
                from: 'פרסום המונים <info@pirsum-hamonim.com>',
                to: [email],
                subject,
                html: finalHtml,
                reply_to: ['info@pirsum-hamonim.com'],
            });
        }

        // שליחה בקבוצות (batch) דרך Resend
        let sent = 0;
        let failed = 0;
        for (let i = 0; i < messages.length; i += 50) {
            const batch = messages.slice(i, i + 50);
            try {
                const resp = await fetch('https://api.resend.com/emails/batch', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${RESEND_API_KEY}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(batch),
                });
                if (resp.ok) {
                    sent += batch.length;
                } else {
                    failed += batch.length;
                    console.error('Resend batch failed:', resp.status, await resp.text().catch(() => ''));
                }
            } catch (e) {
                failed += batch.length;
                console.error('Resend batch error:', e);
            }
        }

        // רישום השליחה ביומן התקשורת (AdminEmail)
        const logRecords = emails.map((email: string) => ({
            business_id: issue.id,
            business_name: `ניוזלטר מבצעים #${issue.issue_number}`,
            to_email: email,
            subject,
            email_type: 'newsletter',
            send_method: 'resend',
            html_body: null,
            from_name: 'פרסום המונים',
            reply_to: 'info@pirsum-hamonim.com',
            resend_email_id: null,
            sent_at: new Date().toISOString(),
            description: `גיליון ${issue.issue_number} · ${issue.date_text || ''}`.slice(0, 1000),
        }));
        for (let i = 0; i < logRecords.length; i += 500) {
            await base44.asServiceRole.entities.AdminEmail.bulkCreate(
                logRecords.slice(i, i + 500),
            ).catch((e: any) => console.error('AdminEmail log failed:', e));
        }

        await base44.asServiceRole.entities.NewsletterIssue.update(issue.id, {
            status: 'sent',
            email_sent_at: new Date().toISOString(),
            email_recipients_count: sent,
        }).catch(() => {});

        return Response.json({ success: true, sent, failed, total: emails.length });
    } catch (error) {
        console.error('sendWeeklyNewsletter failed:', error);
        return Response.json({ success: false, error: String((error as any)?.message || error) }, { status: 500 });
    }
});