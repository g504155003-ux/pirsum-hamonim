import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// פונקציה לילית:
// 1. מנקה נקודות קידום שפג תוקפן (מעל 30 ימים)
// 2. משלים נקודות קידום חסרות משליחות דיוור יזום ב-30 הימים האחרונים (backfill היסטורי)
// 3. מכבה עסקים שתקופת הפרסום שלהם הסתיימה

const PROMOTION_POINT_VALIDITY_MS = 30 * 24 * 60 * 60 * 1000;
const PROACTIVE_TYPES = new Set(['promotion', 'recommendation']);

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const now = new Date();
        const cutoff = new Date(now.getTime() - PROMOTION_POINT_VALIDITY_MS);

        let page = 0;
        const pageSize = 500;
        let cleanedCount = 0;
        let backfilledCount = 0;
        let deactivatedCount = 0;
        let hasMore = true;

        while (hasMore) {
            const batch = await base44.asServiceRole.entities.Business.list('-created_date', pageSize, page * pageSize);
            if (!batch || batch.length === 0) break;

            for (const business of batch) {
                const updates = {};
                const origPoints = Array.isArray(business.promotion_points) ? business.promotion_points : [];

                // 1. ניקוי נקודות קידום שפג תוקפן
                const validPoints = origPoints.filter(ts => {
                    const d = new Date(ts);
                    return !isNaN(d.getTime()) && d >= cutoff;
                });
                if (validPoints.length !== origPoints.length) {
                    updates.promotion_points = validPoints;
                    cleanedCount++;
                }

                // 2. Backfill — השלמת נקודות קידום משליחות דיוור יזום (פרסומי/בקשת המלצה) ב-30 הימים האחרונים.
                // כל שליחה מקנה נקודה אחת; אם חסרות נקודות מול רשומות ההיסטוריה — מוסיפים אותן עם תאריך השליחה.
                const history = Array.isArray(business.recipients_history) ? business.recipients_history : [];
                const recentProactive = history.filter(h => {
                    if (!h || !h.sent_date) return false;
                    if (!PROACTIVE_TYPES.has(h.type)) return false;
                    const d = new Date(h.sent_date);
                    return !isNaN(d.getTime()) && d >= cutoff;
                });

                if (recentProactive.length > validPoints.length) {
                    const diff = recentProactive.length - validPoints.length;
                    // מתייגים נקודות חסרות בתאריך השליחה (החדש ביותר) כדי שיפקעו בעוד כחודש מהשליחה
                    const sortedRecent = recentProactive
                        .map(h => new Date(h.sent_date).getTime())
                        .filter(t => !isNaN(t))
                        .sort((a, b) => b - a);
                    const backfill = [];
                    for (let i = 0; i < diff; i++) {
                        const ts = sortedRecent[i % sortedRecent.length];
                        backfill.push(new Date(ts).toISOString());
                    }
                    updates.promotion_points = [...validPoints, ...backfill];
                    backfilledCount += diff;
                }

                // 3. כיבוי עסקים שתקופת הפרסום שלהם הסתיימה
                if (business.is_active && business.publishing_end_date) {
                    const endDate = new Date(business.publishing_end_date);
                    if (!isNaN(endDate.getTime()) && endDate < now) {
                        updates.is_active = false;
                        deactivatedCount++;
                    }
                }

                if (Object.keys(updates).length > 0) {
                    try {
                        await base44.asServiceRole.entities.Business.update(business.id, updates);
                    } catch (e) {
                        console.error(`Failed to update business ${business.id}:`, e.message);
                    }
                }
            }

            hasMore = batch.length === pageSize;
            page++;
        }

        return Response.json({
            success: true,
            cleaned_points: cleanedCount,
            backfilled_points: backfilledCount,
            deactivated: deactivatedCount,
            run_at: now.toISOString()
        });
    } catch (error) {
        console.error('recalcPromotionPoints error:', error);
        return Response.json({ success: false, error: error.message }, { status: 500 });
    }
});