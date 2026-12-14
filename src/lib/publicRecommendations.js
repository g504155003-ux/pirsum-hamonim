import { base44 } from '@/api/base44Client';

// המלצות מאושרות לתצוגה ציבורית — מגיעות מהשרת בלי כתובות מייל.
export async function getPublicRecommendations(params = {}) {
    const res = await base44.functions.invoke('getPublicRecommendations', params);
    return res?.data?.recommendations || [];
}
