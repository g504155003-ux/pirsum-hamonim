import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

// שליחת הודעה לממליץ בצד השרת, כדי שכתובת המייל שלו לא תגיע לדפדפן של השולח.
const escapeHtml = (s: unknown) => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me().catch(() => null);
        if (!user?.email) return Response.json({ error: 'unauthorized' }, { status: 401 });

        const body = await req.json().catch(() => ({}));
        const message = String(body.message || '').trim();
        if (!body.recommendation_id || !message || message.length > 2000) {
            return Response.json({ error: 'invalid' }, { status: 400 });
        }

        const rec = await base44.asServiceRole.entities.Recommendation.get(String(body.recommendation_id)).catch(() => null);
        if (!rec || !rec.admin_approved || !rec.business_owner_approved || !rec.allow_messages || !rec.user_email) {
            return Response.json({ error: 'not_available' }, { status: 404 });
        }
        if (String(rec.user_email).toLowerCase() === String(user.email).toLowerCase()) {
            return Response.json({ error: 'self' }, { status: 400 });
        }

        const senderName = user.full_name || user.email;
        const subject = `הודעה חדשה בנוגע להמלצה שלך על ${rec.business_name}`;
        const fromName = 'פרסום המונים - הודעה מהממליצים';
        const html = `
            <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                <h2 style="color: #8b5cf6;">קיבלת הודעה חדשה!</h2>
                <p>שלום ${escapeHtml(rec.display_name)},</p>
                <p>${escapeHtml(senderName)} שלח/ה לך הודעה בנוגע להמלצה שלך על <strong>${escapeHtml(rec.business_name)}</strong>:</p>
                <div style="background: #f3f4f6; border-radius: 12px; padding: 20px; margin: 20px 0;">
                    <p style="color: #1f2937; margin: 0; white-space: pre-wrap;">${escapeHtml(message)}</p>
                </div>
                <div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 16px; margin: 20px 0;">
                    <p style="color: #92400e; font-size: 13px; margin: 0;">
                        💬 <strong>רוצה להגיב?</strong> לחיצה על כפתור "תשובה" במייל תשלח את התגובה ישירות ל-${escapeHtml(senderName)}.
                    </p>
                </div>
                <p style="color: #9ca3af; font-size: 12px; margin-top: 32px;">
                    קיבלת מייל זה כי אישרת לקבל הודעות בנוגע להמלצה שלך באתר פרסום המונים.
                </p>
            </div>`;

        const recMsg = await base44.asServiceRole.entities.RecommendationMessage.create({
            recommendation_id: rec.id,
            recipient_email: rec.user_email,
            sender_name: senderName,
            sender_email: user.email,
            message,
            sent_date: new Date().toISOString(),
            sent_html: html,
            sent_subject: subject,
            sent_from_name: fromName,
            sent_reply_to: user.email,
        });

        // owner_email של המעקב אינו השולח — אחרת הוא היה יכול לקרוא את מייל הנמען מרשומת המעקב
        const sendRes: any = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
            to: rec.user_email,
            subject,
            html,
            from_name: fromName,
            reply_to: user.email,
            tracking: { source_type: 'recommendation', source_id: recMsg.id, owner_email: 'admin-only', business_id: rec.business_id || null },
        });
        const result = sendRes?.data ?? sendRes;
        if (result?.success === false) {
            return Response.json({ error: 'not_sent' }, { status: 409 });
        }

        return Response.json({ success: true });
    } catch (error) {
        console.error('sendMessageToRecommender error:', error);
        return Response.json({ error: 'failed' }, { status: 500 });
    }
});
