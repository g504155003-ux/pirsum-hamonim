import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';

// Business likes (separate from favorites): DealLike rows keyed "biz:<businessId>", counted and toggled by toggleDealLike.
// All the cards that mount together are counted in one call.
const KEY = (id) => ['businessLikes', id];
const likeKey = (id) => `biz:${id}`;

let pending = new Map();
let timer = null;
function flush() {
  const batch = pending;
  pending = new Map();
  timer = null;
  const ids = [...batch.keys()];
  base44.functions.invoke('toggleDealLike', { counts: ids.map(likeKey) })
    .then((res) => {
      const counts = res?.data?.counts || {};
      batch.forEach((rs, id) => rs.forEach((r) => r.resolve(counts[likeKey(id)] || 0)));
    })
    .catch((err) => batch.forEach((rs) => rs.forEach((r) => r.reject(err))));
}
function fetchCount(id) {
  return new Promise((resolve, reject) => {
    if (!pending.has(id)) pending.set(id, []);
    pending.get(id).push({ resolve, reject });
    if (pending.size >= 100) { clearTimeout(timer); flush(); } else if (!timer) timer = setTimeout(flush, 50);
  });
}

export function useBusinessLikes(businessId, user) {
  const qc = useQueryClient();
  const { data: likes = 0 } = useQuery({ queryKey: KEY(businessId), queryFn: () => fetchCount(businessId), enabled: !!businessId, staleTime: 1000 * 60 * 2, retry: false });
  const { data: mine = [] } = useQuery({
    queryKey: ['myBusinessLikes', user?.email],
    enabled: !!user?.email,
    staleTime: 1000 * 60 * 5,
    queryFn: async () => (await base44.entities.DealLike.filter({ user_email: user.email }, '-created_date', 1000).catch(() => [])).map((l) => l.deal_id),
  });
  const liked = mine.includes(likeKey(businessId));

  const toggle = async () => {
    if (!user) { base44.auth.redirectToLogin(window.location.href); return; }
    const prev = { likes, mine };
    qc.setQueryData(KEY(businessId), Math.max(0, likes + (liked ? -1 : 1)));
    qc.setQueryData(['myBusinessLikes', user.email], liked ? mine.filter((k) => k !== likeKey(businessId)) : [...mine, likeKey(businessId)]);
    try {
      const res = await base44.functions.invoke('toggleDealLike', { dealId: likeKey(businessId) });
      const body = res?.data || res;
      if (body && typeof body.likes === 'number') qc.setQueryData(KEY(businessId), body.likes);
    } catch {
      qc.setQueryData(KEY(businessId), prev.likes);
      qc.setQueryData(['myBusinessLikes', user.email], prev.mine);
    }
  };
  return { likes, liked, toggle };
}
