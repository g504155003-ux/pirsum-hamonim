import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { escapeHtml } from '../../shared/escapeHtml.ts';

/**
 * נקרא כשמנהל מאשר המלצה. שולח לבעל העסק מייל אישור קצר וקולע:
 * ההמלצה אושרה ותופיע בדף העסק, יותר המלצות = יותר לקוחות,
 * ורק 6 העסקים עם מספר ההמלצות הגבוה ביותר מופיעים ב"המומלצים ביותר" בעמוד הבית.
 * מוגבל למנהלים בלבד.
 */
const APP_URL = 'https://pirsum-hamonim.com';

export default async function(req: Request): Promise<Response> {
    try {
        const base44 = createClientFromRequest(req);
        const caller = await base44.auth.me().catch(() => null);
        if (!caller || caller.role !== 'admin') {
            return Response.json({ error: 'Unauthorized' }, { status: 403 });
        }

        const { recommendation_id } = await req.json().catch(() => ({}));
        if (!recommendation_id) {
            return Response.json({ error: 'Missing recommendation_id' }, { status: 400 });
        }

        const rec = await base44.asServiceRole.entities.Recommendation.get(String(recommendation_id));
        if (!rec || !rec.business_owner_email) {
            return Response.json({ error: 'Recommendation or owner email not found' }, { status: 404 });
        }

        const ownerEmail = String(rec.business_owner_email).trim();
        const businessName = escapeHtml(rec.business_name || '');
        const recommender = escapeHtml(rec.display_name || 'גולש');
        const commentHtml = rec.comment ? escapeHtml(rec.comment).replace(/\n/g, '<br>') : '';

        const subject = `ההמלצה שלך אושרה 🎉 — "${businessName}"`;

        const html = `
            <div dir="rtl" style="font-family: Arial, sans-serif; line-height: 1.7; color: #0f172a; text-align: right;">
                <h2 style="margin-bottom: 8px;">ההמלצה שלך אושרה 🎉</h2>
                <p>ההמלצה החדשה מ<strong>${recommender}</strong> לעסק <strong>${businessName}</strong> אושרה ומופיעה כעת בדף העסק שלך.</p>
                ${commentHtml ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 16px;margin:12px 0;color:#475569;">"${commentHtml}"</div>` : ''}
                <p style="margin-top: 16px;">ככל שהעסק שלך יצבור יותר המלצות, כך גוברים הסיכויים ללקוחות נוספים.</p>
                <p style="background:#fdf2f8;border-right:4px solid #db2777;border-radius:6px;padding:10px 14px;margin:14px 0;">
                    <strong>טיפ חשוב:</strong> רק 6 העסקים עם מספר ההמלצות הגבוה ביותר מופיעים בעמוד הבית תחת "המומלצים ביותר" — עוד המלצות = חשיפה מובילה בעמוד הראשון.
                </p>
                <p>
                    <a href="${APP_URL}/Dashboard" style="display:inline-block;background:#0d9488;color:#ffffff;padding:10px 22px;border-radius:8px;text-decoration:none;font-weight:700;">
                        לאזור האישי
                    </a>
                </p>
            </div>`;

        const res = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
            to: ownerEmail,
            subject,
            html,
            from_name: 'פרסום המונים',
            business_id: rec.business_id || null,
            business_name: rec.business_name || null,
            email_type: 'recommendation'
        });

        const ok = res?.data?.success || res?.success;
        if (!ok) {
            return Response.json({ success: false, status: 'failed_to_send', details: res?.data || res }, { status: 200 });
        }

        return Response.json({ success: true, to: ownerEmail, status: res?.data?.status || res?.status || 'sent' });
    } catch (error) {
        console.error('notifyRecommendationApproved error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}