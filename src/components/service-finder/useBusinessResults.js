import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

// מבצע נחשב פעיל רק אם יש קישור תקין ותאריך תפוגה עתידי
const isPromoActive = (promo) => {
    const url = typeof promo?.url === 'string' ? promo.url.trim() : '';
    const expiry = promo?.expires_at ? new Date(promo.expires_at).getTime() : NaN;
    return /^https:\/\//i.test(url) && Number.isFinite(expiry) && expiry > Date.now();
};

export default function useBusinessResults(ids) {
    return useQuery({
        queryKey: ['service-finder-businesses', ...ids],
        enabled: ids.length > 0,
        staleTime: 60_000,
        retry: false,
        queryFn: async () => {
            const [page, recommendationsPage] = await Promise.all([
                base44.entities.Business.filter({
                    id: { $in: ids },
                    is_active: true,
                    is_draft: { $ne: true },
                    $or: [
                        { publishing_end_date: null },
                        { publishing_end_date: { $exists: false } },
                        { publishing_end_date: { $gt: new Date().toISOString() } },
                    ],
                }, {
                    limit: ids.length,
                    fields: ['id', 'name', 'description', 'image_urls', 'main_category', 'sub_category', 'categories', 'locations', 'phone_numbers', 'temporary_image_url', 'temporary_image_expiry_date', 'temporary_image_hidden'],
                }),
                base44.entities.Recommendation.filter(
                    { business_id: { $in: ids }, admin_approved: true },
                    { limit: 500, fields: ['business_id'] }
                ).catch(() => ({ items: [] })),
            ]);

            const recommendationCounts = new Map();
            (recommendationsPage?.items || []).forEach((recommendation) => {
                const current = recommendationCounts.get(recommendation.business_id) || 0;
                recommendationCounts.set(recommendation.business_id, current + 1);
            });

            const byId = new Map(page.items.map((business) => [business.id, business]));
            const ordered = ids
                .map((id) => byId.get(id))
                .filter(Boolean)
                .map((business) => {
                    // המבצע נשמר בשדות התמונה הזמנית — בונים ממנו אובייקט מבצע לתצוגה
                    const promo = {
                        url: business.temporary_image_url,
                        expires_at: business.temporary_image_expiry_date,
                    };
                    const promoActive = business.temporary_image_hidden !== true && isPromoActive(promo);
                    return {
                        ...business,
                        active_promotion: promoActive ? promo : null,
                        has_promotion: promoActive,
                        has_recommendation: (recommendationCounts.get(business.id) || 0) > 0,
                    };
                });

            // עסקים עם מבצע פעיל או לפחות המלצה מוצגים ראשונים, וסדר המקורי נשמר בין השאר
            return [
                ...ordered.filter((b) => b.has_promotion || b.has_recommendation),
                ...ordered.filter((b) => !b.has_promotion && !b.has_recommendation),
            ];
        },
    });
}