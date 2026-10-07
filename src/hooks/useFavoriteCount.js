import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';

const FAV_KEY = (id) => ['favoriteCount', id];

// איחוד בקשות: כל הכרטיסים שנטענים יחד נשלחים בקריאה אחת לשרת.
let pending = new Map();
let timer = null;

function flush() {
  const batch = pending;
  pending = new Map();
  timer = null;
  const ids = [...batch.keys()];
  base44.functions.invoke('getFavoriteCountsBatch', { business_ids: ids })
    .then((res) => {
      const counts = res?.data?.counts || {};
      batch.forEach((resolvers, id) => resolvers.forEach((r) => r.resolve(counts[id] || 0)));
    })
    .catch((err) => batch.forEach((resolvers) => resolvers.forEach((r) => r.reject(err))));
}

function fetchCount(businessId) {
  return new Promise((resolve, reject) => {
    if (!pending.has(businessId)) pending.set(businessId, []);
    pending.get(businessId).push({ resolve, reject });
    if (pending.size >= 200) { clearTimeout(timer); flush(); }
    else if (!timer) timer = setTimeout(flush, 50);
  });
}

// שולף את ספירת המועדפים לעסק — דרך getFavoriteCountsBatch (כמו בעמוד האנליטיקס).
export function useFavoriteCount(businessId) {
  const { data } = useQuery({
    queryKey: FAV_KEY(businessId),
    queryFn: () => fetchCount(businessId),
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