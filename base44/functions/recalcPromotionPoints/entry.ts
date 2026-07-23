import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// פונקציה לילית:
// 1. מנקה נקודות קידום שפג תוקפן (מעל 30 ימים)
// 2. מכבה עסקים שתקופת הפרסום שלהם הסתיימה

const PROMOTION_POINT_VALIDITY_MS = 30 * 24 * 60 * 60 * 1000;

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const now = new Date();
        const cutoff = new Date(now.getTime() - PROMOTION_POINT_VALIDITY_MS);

        let page = 0;
        const pageSize = 500;
        let cleanedCount = 0;
        let deactivatedCount = 0;
        let hasMore = true;

        while (hasMore) {
            const batch = await base44.asServiceRole.entities.Business.list('-created_date', pageSize, page * pageSize);
            if (!batch || batch.length === 0) break;

            for (const business of batch) {
                const updates = {};

                // 1. ניקוי נקודות קידום שפג תוקפן
                if (Array.isArray(business.promotion_points) && business.promotion_points.length > 0) {
                    const validPoints = business.promotion_points.filter(ts => {
                        const d = new Date(ts);
                        return !isNaN(d.getTime()) && d >= cutoff;
                    });
                    if (validPoints.length !== business.promotion_points.length) {
                        updates.promotion_points = validPoints;
                        cleanedCount++;
                    }
                }

                // 2. כיבוי עסקים שתקופת הפרסום שלהם הסתיימה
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
            deactivated: deactivatedCount,
            run_at: now.toISOString()
        });
    } catch (error) {
        console.error('recalcPromotionPoints error:', error);
        return Response.json({ success: false, error: error.message }, { status: 500 });
    }
});