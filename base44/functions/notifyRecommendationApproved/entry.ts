import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { escapeHtml } from '../../shared/escapeHtml.ts';
import { h1, p, notice, card, button } from '../../shared/mchadashEmail.ts';

/**
 * נקרא כשמנהל מאשר המלצה. שולח לבעל העסק מייל אישור קצר וקולע:
 * ההמלצה אושרה ותופיע בדף העסק, יותר המלצות = יותר לקוחות,
 * וחישוב דינמי: כמה המלצות עוד חסרות לעסק כדי להופיע בעמוד הבית
 * תחת "המומלצים ביותר" (6 המובילים) — מבלי לחשוף את שמות העסקים האחרים.
 * מוגבל למנהלים בלבד.
 */
const APP_URL = 'https://pirsum-hamonim.com';
const DAY_MS = 24 * 60 * 60 * 1000;

/** תאריך סיום תקופת הפרסום — רפליקציה של src/lib/promotionUtils (מקור האמת בצד השרת). */
function getPublishingEndDate(b) {
    if (!b) return null;
    if (b.publishing_end_date) {
        const d = new Date(b.publishing_end_date);
        if (!isNaN(d.getTime())) return d;
    }
    if (b.payment_plan === 'premium' && b.payment_status === 'paid' && b.payment_date && b.payment_months) {
        const d = new Date(b.payment_date);
        if (!isNaN(d.getTime())) { d.setMonth(d.getMonth() + parseInt(b.payment_months)); return d; }
    }
    if (b.current_month_start_date) {
        const monthStart = new Date(b.current_month_start_date);
        if (isNaN(monthStart.getTime())) return null;
        const hist = (b.recipients_history || []).filter(r => r?.sent_date && new Date(r.sent_date) >= monthStart);
        const monthsEarned = Math.floor(hist.length / 7);
        return new Date(monthStart.getTime() + monthsEarned * 30 * DAY_MS + DAY_MS);
    }
    return null;
}

function isPublishingActive(b) {
    if (!b?.is_active) return false;
    const end = getPublishingEndDate(b);
    if (!end) return false;
    return Math.floor((end.getTime() - Date.now()) / DAY_MS) > 0;
}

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
        const businessId = String(rec.business_id || '');
        const businessName = escapeHtml(rec.business_name || '');
        const recommender = escapeHtml(rec.display_name || 'גולש');
        const commentHtml = rec.comment ? escapeHtml(rec.comment).replace(/\n/g, '<br>') : '';

        // --- חישוב "כמה עוד המלצות צריך כדי להופיע בעמוד הבית" ---
        // ספירת המלצות מאושרות לכל עסק (בדיוק כמו בעמוד הבית)
        const agg = await base44.asServiceRole.entities.Recommendation.aggregate({
            query: { admin_approved: true, business_owner_approved: true },
            groupBy: 'business_id'
        });
        const counts: Record<string, number> = {};
        (agg?.rows || []).forEach((r: any) => {
            if (r?.business_id) counts[String(r.business_id)] = r.count || 0;
        });

        const candidateIds = Object.keys(counts);
        let thisCount = counts[businessId] || 0;
        let thisSubActive = false;

        // שליפת העסקים בעלי המלצות לבדיקת פעילות מינוי (מסנן את מי שבאמת מופיע)
        const bizRes = candidateIds.length > 0
            ? await base44.asServiceRole.entities.Business.filter({ id: { $in: candidateIds }, is_active: true }, { limit: 1000 })
            : { items: [] };
        const bizItems = (bizRes && Array.isArray((bizRes as any).items)) ? (bizRes as any).items
            : (Array.isArray(bizRes) ? bizRes : []);

        // בניית "המומלצים" — רק עסקים פעילים עם מינוי פעיל ולפחות המלצה אחת
        const pool = bizItems
            .filter(isPublishingActive)
            .filter((b: any) => (counts[b.id] || 0) > 0)
            .map((b: any) => ({ id: b.id, count: counts[b.id] || 0 }))
            .sort((a: any, b: any) => b.count - a.count);

        let homepageLine = '';
        const TOP = 6;

        if (businessId) {
            const me = bizItems.find((b: any) => b.id === businessId);
            thisSubActive = !!me && isPublishingActive(me);

            if (pool.length < TOP) {
                // אין עדיין 6 מומלצים — מי שפעיל עם לפחות המלצה אחת כבר מופיע
                if (thisSubActive && thisCount > 0) {
                    homepageLine = notice(`העסק שלך כבר מופיע בעמוד הבית תחת "המומלצים ביותר"! המשיכו לאסוף המלצות כדי לטפס לראש הרשימה.`, undefined, 'green');
                } else if (thisSubActive) {
                    homepageLine = notice(`עוד המלצה אחת — והעסק שלך יופיע בעמוד הבית תחת "המומלצים ביותר".`, undefined, 'yellow');
                } else {
                    homepageLine = notice(`ככל שתצבור יותר המלצות, כך גוברים הסיכויים שהעסק יופיע בעמוד הבית תחת "המומלצים ביותר".`, undefined, 'blue');
                }
            } else {
                const topIds = new Set(pool.slice(0, TOP).map((p: any) => p.id));
                const threshold = pool[TOP - 1].count;
                if (topIds.has(businessId)) {
                    homepageLine = notice(`העסק שלך כבר מופיע בעמוד הבית תחת "המומלצים ביותר"! המשיכו לאסוף המלצות כדי לשמור על המקום ולטפס לראש הרשימה.`, undefined, 'green');
                } else {
                    const needed = Math.max(1, threshold + 1 - thisCount);
                    homepageLine = notice(`כרגע אתה צריך עוד <strong>${needed}</strong> המלצות בלבד כדי להופיע בעמוד הבית תחת "המומלצים ביותר".`, undefined, 'yellow');
                }
            }
        }

        const subject = `ההמלצה שלך אושרה 🎉 — "${businessName}"`;

        const html = [
            h1('ההמלצה שלך אושרה'),
            p(`ההמלצה החדשה מ<strong>${recommender}</strong> לעסק <strong>${businessName}</strong> אושרה ומופיעה כעת בדף העסק שלך.`),
            commentHtml ? card(`"${commentHtml}"`) : '',
            homepageLine,
            p('ככל שהעסק שלך יצבור יותר המלצות, כך גוברים הסיכויים ללקוחות נוספים.'),
            p('בעמוד הבית מופיעים 6 העסקים עם מספר ההמלצות הגבוה ביותר תחת "המומלצים ביותר".', { muted: true, small: true }),
            button(`${APP_URL}/Dashboard`, 'לאזור האישי'),
        ].join('');

        const res = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
            to: ownerEmail,
            subject,
            html,
            from_name: 'מ׳חדש',
            business_id: rec.business_id || null,
            business_name: rec.business_name || null,
            email_type: 'recommendation'
        });

        const ok = res?.data?.success || res?.success;
        if (!ok) {
            return Response.json({ success: false, status: 'failed_to_send', details: res?.data || res }, { status: 200 });
        }

        return Response.json({
            success: true,
            to: ownerEmail,
            status: res?.data?.status || res?.status || 'sent',
            thisCount,
            thisSubActive
        });
    } catch (error) {
        console.error('notifyRecommendationApproved error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}