import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { addDays } from 'npm:date-fns@3.6.0';

// העברה חד-פעמית: מחשב publishing_end_date ו-promotion_points עבור עסקים קיימים.
//
// לוגיקת מיגרציה:
// - publishing_end_date:
//   - פרמיום ששילם: payment_date + payment_months
//   - קהילתי: current_month_start_date + (חודשים שנצברו * 30) + 1
//   - אם אין שום נתון: לא מגדיר
//
// - promotion_points:
//   - מזריע מתוך recipients_history — כל רשומה (שאינה gift/free-virtual) ב-30 הימים האחרונים = נקודה אחת

const PROMOTION_POINT_VALIDITY_MS = 30 * 24 * 60 * 60 * 1000;

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const now = new Date();
        const cutoff = new Date(now.getTime() - PROMOTION_POINT_VALIDITY_MS);

        let page = 0;
        const pageSize = 200;
        let migrated = 0;
        let hasMore = true;

        while (hasMore) {
            const batch = await base44.asServiceRole.entities.Business.list('-created_date', pageSize, page * pageSize);
            if (!batch || batch.length === 0) break;

            for (const business of batch) {
                const updates = {};

                // חישוב publishing_end_date אם חסר
                if (!business.publishing_end_date) {
                    if (business.payment_plan === 'premium' && business.payment_status === 'paid' && business.payment_date && business.payment_months) {
                        const d = new Date(business.payment_date);
                        d.setMonth(d.getMonth() + parseInt(business.payment_months));
                        updates.publishing_end_date = d.toISOString();
                    } else if (business.current_month_start_date) {
                        const monthStart = new Date(business.current_month_start_date);
                        const historyFromStart = (business.recipients_history || []).filter(r => {
                            if (!r?.sent_date) return false;
                            return new Date(r.sent_date) >= monthStart;
                        });
                        const monthsEarned = Math.floor(historyFromStart.length / 7);
                        const endDate = addDays(monthStart, monthsEarned * 30 + 1);
                        updates.publishing_end_date = endDate.toISOString();
                    }
                }

                // חישוב promotion_points אם חסר או ריק
                if (!Array.isArray(business.promotion_points) || business.promotion_points.length === 0) {
                    const recentHistory = (business.recipients_history || [])
                        .filter(r => {
                            if (!r?.sent_date) return false;
                            const d = new Date(r.sent_date);
                            if (isNaN(d.getTime())) return false;
                            if (d < cutoff) return false;
                            // סינון נמענים וירטואליים
                            if (r.email && (r.email.includes('@system') || r.email.startsWith('free-virtual-') || r.email.startsWith('gift-'))) return false;
                            return true;
                        })
                        .map(r => new Date(r.sent_date).toISOString());

                    if (recentHistory.length > 0) {
                        updates.promotion_points = recentHistory;
                    }
                }

                if (Object.keys(updates).length > 0) {
                    try {
                        await base44.asServiceRole.entities.Business.update(business.id, updates);
                        migrated++;
                    } catch (e) {
                        console.error(`Failed to migrate business ${business.id}:`, e.message);
                    }
                }
            }

            hasMore = batch.length === pageSize;
            page++;
        }

        return Response.json({
            success: true,
            migrated,
            run_at: now.toISOString()
        });
    } catch (error) {
        console.error('migratePublishingDates error:', error);
        return Response.json({ success: false, error: error.message }, { status: 500 });
    }
});