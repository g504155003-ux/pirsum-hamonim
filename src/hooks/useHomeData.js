import { getPublicRecommendations } from '@/lib/publicRecommendations';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { differenceInDays } from 'date-fns';
import { isBusinessSubscriptionActive } from '@/lib/businessSubscriptionUtils';
import { getActivePromotionPointsCount } from '@/lib/promotionUtils';

/**
 * useHomeData — מקור יחיד לכל הדירוגים בעמוד הבית ובעמודי הרשימות.
 * טוען עסקים פעילים, המלצות מאושרות, קטגוריות-על, הגדרות, וספירות מועדפים בבצ' אחד.
 */
const isPromoActive = (b, now) => {
    if (!b || !b.temporary_image_url || !b.temporary_image_expiry_date) return false;
    const exp = new Date(b.temporary_image_expiry_date);
    return !isNaN(exp.getTime()) && exp > now && !b.temporary_image_hidden;
};

const slugify = (name) => (name || '').trim().replace(/\s+/g, '-');

// מביא ספירות מועדפים לכל העסקים במנות של 200
async function fetchAllFavoriteCounts(ids) {
    const counts = {};
    for (let i = 0; i < ids.length; i += 200) {
        const batch = ids.slice(i, i + 200);
        try {
            const res = await base44.functions.invoke('getFavoriteCountsBatch', { business_ids: batch });
            const c = res?.data?.counts || res?.counts || {};
            Object.assign(counts, c);
        } catch (_) {}
    }
    return counts;
}

export function useHomeData() {
    const { data: activeBusinesses, isLoading } = useQuery({
        queryKey: ['activeBusinesses'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }, undefined, 1000),
        staleTime: 1000 * 60 * 5,
        placeholderData: (prev) => prev,
        retry: 2,
    });

    const { data: allRecommendations = [] } = useQuery({
        queryKey: ['approvedRecommendations'],
        queryFn: () => getPublicRecommendations({ both_approved: true }),
        staleTime: 1000 * 60 * 10,
        placeholderData: [],
    });

    const { data: superCategoriesData = [] } = useQuery({
        queryKey: ['superCategories'],
        queryFn: () => base44.entities.SuperCategory.list('order', 100),
        staleTime: 1000 * 60 * 10,
        placeholderData: [],
    });

    const { data: hideSettings = [] } = useQuery({
        queryKey: ['hideBusinessCountsSetting'],
        queryFn: () => base44.entities.SystemSetting.filter({ key: 'hide_business_counts' }),
        staleTime: 1000 * 60 * 10,
        placeholderData: [],
    });

    const safe = (activeBusinesses && Array.isArray(activeBusinesses)) ? activeBusinesses : [];
    const businesses = safe.filter(isBusinessSubscriptionActive);
    const idsKey = businesses.map(b => b.id).join(',');

    const { data: favoriteCounts = {} } = useQuery({
        queryKey: ['allFavoriteCounts', idsKey],
        queryFn: () => fetchAllFavoriteCounts(businesses.map(b => b.id)),
        enabled: businesses.length > 0,
        staleTime: 1000 * 60 * 5,
    });

    const data = (() => {
        const recs = Array.isArray(allRecommendations) ? allRecommendations : [];
        const recommendationCounts = {};
        recs.forEach(rec => {
            if (rec && rec.business_id) recommendationCounts[rec.business_id] = (recommendationCounts[rec.business_id] || 0) + 1;
        });

        const now = new Date();

        // קטגוריות-על פעילות + תתי-קטגוריות + אייקונים
        const activeSuperNames = new Set();
        const activeSubMap = {};
        const businessCities = new Set();
        businesses.forEach(b => {
            const main = b.main_category?.trim();
            if (main) {
                activeSuperNames.add(main);
                const sub = b.sub_category?.trim();
                if (sub) {
                    if (!activeSubMap[main]) activeSubMap[main] = new Set();
                    activeSubMap[main].add(sub);
                }
            }
            (b.locations || []).forEach(l => businessCities.add(l));
            (b.addresses || []).forEach(a => a.city && businessCities.add(a.city));
        });

        const mainCategoryMap = {};
        const superCategoryIcons = {};
        const superCategoriesForGrid = [];
        (superCategoriesData || []).forEach(sc => {
            const name = sc.name?.trim();
            if (!name) return;
            const activeSubs = activeSubMap[name] || new Set();
            const subs = (sc.sub_categories || []).filter(s => activeSubs.has(s.name.trim())).map(s => s.name);
            if (activeSuperNames.has(name)) {
                superCategoryIcons[name] = sc.icon;
                mainCategoryMap[name] = Array.from(subs).sort();
            }
            // ריבועי הקטגוריות — כולל קטגוריות ללא עסקים פעילים? נציג רק פעילות בהתאם להגיון הקיים.
            if (activeSuperNames.has(name) || (sc.sub_categories && sc.sub_categories.length)) {
                superCategoriesForGrid.push({ name, icon: sc.icon, slug: slugify(name), order: sc.order || 0 });
            }
        });

        const sortedMainCategoryMap = {};
        Object.keys(mainCategoryMap).forEach(k => { sortedMainCategoryMap[k] = mainCategoryMap[k]; });

        // דירוגים
        const byUpdatedDesc = (a, b) => new Date(b.updated_date || 0) - new Date(a.updated_date || 0);
        const byCreatedDesc = (a, b) => new Date(b.created_date || 0) - new Date(a.created_date || 0);
        const byViewDesc = (a, b) => (b.view_count || 0) - (a.view_count || 0);
        const byRecDesc = (a, b) => (recommendationCounts[b.id] || 0) - (recommendationCounts[a.id] || 0);
        const byPromoting = (a, b) => {
            const aPaid = a.payment_status === 'paid' ? 1 : 0;
            const bPaid = b.payment_status === 'paid' ? 1 : 0;
            if (aPaid !== bPaid) return bPaid - aPaid;
            const aPoints = getActivePromotionPointsCount(a);
            const bPoints = getActivePromotionPointsCount(b);
            return bPoints - aPoints;
        };
        const byFavDesc = (a, b) => (favoriteCounts[b.id] || 0) - (favoriteCounts[a.id] || 0);

        const promos = businesses.filter(b => isPromoActive(b, now)).sort(byUpdatedDesc);
        const recommended = businesses.filter(b => (recommendationCounts[b.id] || 0) > 0).sort(byRecDesc);
        const viewed = [...businesses].sort(byViewDesc);
        const newest = [...businesses].sort(byCreatedDesc);
        const promoting = businesses.filter(b => b.payment_status === 'paid' || getActivePromotionPointsCount(b) > 0).sort(byPromoting);
        const favorites = businesses.filter(b => (favoriteCounts[b.id] || 0) > 0).sort(byFavDesc);

        return {
            businesses,
            recommendationCounts,
            favoriteCounts,
            mainCategoryMap: sortedMainCategoryMap,
            superCategoryIcons,
            superCategoriesForGrid: superCategoriesForGrid.sort((a, b) => a.order - b.order),
            allCities: Array.from(businessCities).sort(),
            promos,
            recommended,
            viewed,
            newest,
            promoting,
            favorites,
            hideBusinessCounts: hideSettings?.[0]?.is_enabled === true,
            isLoading,
        };
    })();

    return data;
}