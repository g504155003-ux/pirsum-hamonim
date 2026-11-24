import { createClientFromRequest } from 'npm:@base44/sdk@0.8.41';
import { escapeHtml } from '../../shared/escapeHtml.ts';

/**
 * משוב ציבורי מעמודי השוואת המחירים ורשימת הקניות: שומר את המשוב ושולח מייל לנמעני ההתראות של המנהל.
 * הנמענים נקבעים בצד השרת בלבד.
 */
const FALLBACK_ADMIN_EMAILS = ['g504155003@gmail.com'];
const APP_URL = 'https://pirsum-hamonim.com';
const KINDS: Record<string, string> = { idea: 'רעיון לשיפור', error: 'טעות במחיר או במוצר', other: 'אחר' };

const clip = (v: unknown, n: number) => String(v ?? '').trim().slice(0, n);

export default async function(req: Request): Promise<Response> {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json().catch(() => ({}));
        const message = clip(body.message, 4000);
        if (message.length < 2) return Response.json({ error: 'Missing message' }, { status: 400 });
        const kind = KINDS[body.kind] ? body.kind : 'other';
        const email = clip(body.sender_email, 200);
        const record = {
            kind,
            message,
            sender_name: clip(body.sender_name, 120),
            sender_email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '',
            page: clip(body.page, 200),
            context: clip(body.context, 1000),
            product_id: clip(body.product_id, 40),
            product_name: clip(body.product_name, 300),
            product_barcode: clip(body.product_barcode, 60),
            status: 'new',
        };
        await base44.asServiceRole.entities.PriceFeedback.create(record);

        const recs = await base44.asServiceRole.entities.AdminNotificationRecipient.filter({}).catch(() => []);
        let recipients = (recs || []).filter((r: any) => r.is_active !== false && r.email).map((r: any) => String(r.email).trim()).filter(Boolean);
        if (recipients.length === 0) recipients = FALLBACK_ADMIN_EMAILS;

        const row = (label: string, value: string) => value ? `<p><strong>${label}:</strong> ${escapeHtml(value)}</p>` : '';
        const subject = `משוב חדש על השוואת המחירים: ${KINDS[kind]}`;
        const html = `
            <div dir="rtl" style="font-family: Arial, sans-serif;">
                <h2>התקבל משוב חדש על השוואת המחירים</h2>
                ${row('סוג', KINDS[kind])}
                ${row('מוצר', record.product_name ? `${record.product_name}${record.product_barcode ? ` (${record.product_barcode})` : ''}` : '')}
                <p style="background-color: #f3f4f6; padding: 10px; border-radius: 5px;">${escapeHtml(message).replace(/\n/g, '<br>')}</p>
                ${row('שם', record.sender_name)}
                ${row('מייל לחזרה', record.sender_email)}
                ${row('עמוד', record.page)}
                ${row('הקשר', record.context)}
                <p>
                    <a href="${APP_URL}/AdminPriceFeedback" style="background-color: #0d9488; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
                        לכל המשובים
                    </a>
                </p>
            </div>`;

        let sent = 0;
        for (const to of recipients) {
            try {
                const res = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                    to, subject, html, from_name: 'משוב השוואת מחירים',
                    ...(record.sender_email ? { reply_to: record.sender_email } : {}),
                });
                if (res?.data?.success || res?.success) sent++;
            } catch (err) {
                console.error(`Failed to notify ${to}:`, err);
            }
        }
        return Response.json({ success: true, sent });
    } catch (error) {
        console.error('submitPriceFeedback error:', error);
        return Response.json({ error: 'Failed' }, { status: 500 });
    }
}
