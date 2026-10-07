import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';

const FAV_KEY = (id) => ['favoriteCount', id];

// שולף את ספירת המועדפים לעסק בודד — קריאה ישירה ואמינה דרך getFavoriteCountsBatch.
export function useFavoriteCount(businessId) {
  const { data } = useQuery({
    queryKey: FAV_KEY(businessId),
    queryFn: async () => {
      if (!businessId) return 0;
      const res = await base44.functions.invoke('getFavoriteCountsBatch', { business_ids: [businessId] });
      return res?.counts?.[businessId] ?? 0;
    },
    enabled: !!businessId,
    staleTime: 1000 * 60 * 2,
    retry: false,
  });
  return data ?? 0;
}

export const favoriteCountKey = FAV_KEY;

// עדכון אופטימי כשהמשתמש מוסיף/מסיר מועדף. מקבל את ה-queryClient מהקומפוננטה.
export function bumpFavoriteCount(queryClient, businessId, delta) {
  if (!queryClient || !businessId) return;
  const cur = queryClient.getQueryData(FAV_KEY(businessId)) ?? 0;
  queryClient.setQueryData(FAV_KEY(businessId), Math.max(0, cur + delta));
}

// רענון מהשרת לאחר שינוי.
export function invalidateFavoriteCount(queryClient, businessId) {
  if (!queryClient || !businessId) return;
  queryClient.invalidateQueries(FAV_KEY(businessId));
}