import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useHomeData } from '@/hooks/useHomeData';
import { businessIconUrl } from '@/lib/categoryIcons';
import { coverOf } from '@/lib/topicCovers';
import { createBusinessUrl } from '@/components/business/businessSlug';

// Data for the מ'חדש home page (Figma 331:243): "בכל כניסה — יש חדש".
// Everything is limited to active, paid-up businesses (useHomeData already filters them),
// so the hidden test business and expired businesses never surface here.

const cityOf = (b) => b?.addresses?.find((a) => a?.city)?.city || (b?.locations || []).find((l) => l && l !== 'ארצי') || null;

export function useHomeFeed() {
  const home = useHomeData();
  const byId = Object.fromEntries((home.businesses || []).map((b) => [b.id, b]));
  const ids = Object.keys(byId);

  const { data: deals = [] } = useQuery({
    queryKey: ['home-deals', ids.length],
    enabled: ids.length > 0,
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const all = await base44.entities.Deal.filter({ is_active: true }, '-created_date', 100);
      const now = Date.now();
      return (all || []).filter((d) => byId[d.business_id] && (!d.ends_at || new Date(d.ends_at).getTime() > now));
    },
  });

  const { data: products = [] } = useQuery({
    queryKey: ['home-products', ids.length],
    enabled: ids.length > 0,
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const all = await base44.entities.Product.filter({ is_active: true }, '-created_date', 100);
      return (all || []).filter((p) => byId[p.business_id]);
    },
  });

  // ?preview_business=<id> puts that business first in "מה חדש" (design checks with the hidden test business)
  const previewId = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('preview_business') : null;
  const { data: previewBiz = null } = useQuery({
    queryKey: ['home-preview-business', previewId],
    enabled: !!previewId,
    queryFn: async () => (await base44.entities.Business.filter({ id: previewId }))[0] || null,
  });

  const { data: news = [] } = useQuery({
    queryKey: ['home-news'],
    staleTime: 1000 * 60 * 5,
    queryFn: () => base44.entities.ConsumerNews.filter({ is_published: true }, '-published_at', 8).catch(() => []),
  });

  const biz = (b) => ({
    id: b.id,
    name: b.name,
    url: createBusinessUrl(b.id, b.name),
    logo: b.logo_url || null,
    logoIcon: b.logo_url ? null : businessIconUrl(b),
    image: coverOf(b),
    city: cityOf(b),
    cities: [...new Set([...(b.addresses || []).map((a) => a?.city), ...(b.locations || [])].filter(Boolean))],
    mainCategory: b.main_category?.trim() || null,
    communities: b.communities || [],
    category: b.sub_category || b.main_category || null,
    description: b.description || null,
    views: b.view_count || 0,
    created: b.created_date,
  });

  // Deals: new Deal records + the existing "temporary image" promos, newest first
  const dealCards = [
    ...deals.map((d) => {
      const b = byId[d.business_id];
      return { key: `d-${d.id}`, title: d.title, badge: d.kind === 'new' ? 'חדש' : 'מבצע', label: d.badge_label || null, likeKey: d.id, image: d.image_url || coverOf(b), ends: d.ends_at, created: d.created_date, business: biz(b) };
    }),
    ...(home.promos || []).map((b) => ({ key: `p-${b.id}`, title: `מבצע ב${b.name}`, badge: 'מבצע', likeKey: `promo:${b.id}`, image: b.temporary_image_url, ends: b.temporary_image_expiry_date, created: b.updated_date, business: biz(b), isPdf: /\.pdf([?#]|$)/i.test(b.temporary_image_url || ''), isVideo: /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(b.temporary_image_url || ''), altImage: (b.image_urls || []).find(Boolean) || null })),
  ].filter((x) => x.image && !x.isVideo).sort((a, b) => new Date(b.created) - new Date(a.created));

  const productCards = products.map((p) => ({ ...p, business: biz(byId[p.business_id]) }));

  const newest = [...(previewBiz ? [previewBiz] : []), ...(home.newest || []).filter((b) => b.id !== previewBiz?.id)].slice(0, 12).map(biz);

  // most recommended businesses (same ranking as the main branch: by number of recommendations, only those with at least one)
  const recCounts = home.recommendationCounts || {};
  const recommended = (home.recommended || []).slice(0, 12).map((b) => ({ ...biz(b), recommendations: recCounts[b.id] || 0 }));

  // most viewed businesses (same ranking as the main branch)
  const viewed = (home.viewed || []).slice(0, 12).map(biz);

  // businesses that actively promote themselves (same list as the main branch: paid, or with promotion points)
  const promoting = (home.promoting || []).slice(0, 12).map(biz);

  // "טרי מהשבוע": the freshest mix of deals, products and new businesses
  const fresh = [
    ...dealCards.slice(0, 6).map((d) => ({ key: d.key, title: d.title, sub: d.business.name, image: d.image, url: d.business.url, tag: d.badge, created: d.created })),
    ...productCards.slice(0, 6).map((p) => ({ key: `pr-${p.id}`, title: p.name, sub: p.business.name, image: p.image_url || p.business.image, url: p.business.url, tag: 'חדש', created: p.created_date })),
    ...newest.slice(0, 6).map((b) => ({ key: `b-${b.id}`, title: b.name, sub: b.city || b.category, image: b.logo || b.image, url: b.url, tag: 'עסק חדש', created: b.created })),
  ].filter((x) => x.image).sort((a, b) => new Date(b.created) - new Date(a.created)).slice(0, 12);

  const counts = {};
  (home.businesses || []).forEach((b) => { if (b.main_category) counts[b.main_category.trim()] = (counts[b.main_category.trim()] || 0) + 1; });
  const categories = (home.superCategoriesForGrid || [])
    .map((c) => ({ ...c, count: counts[c.name] || 0 }))
    .filter((c) => c.count > 0)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const cities = [...new Set((home.businesses || []).flatMap((b) => [...(b.addresses || []).map((a) => a?.city), ...(b.locations || [])]).filter((c) => c && c !== 'ארצי'))].sort((a, b) => a.localeCompare(b, 'he'));

  return {
    isLoading: home.isLoading,
    newest,
    recommended,
    viewed,
    promoting,
    deals: dealCards,
    products: productCards,
    news,
    fresh,
    categories,
    cities,
    hideCounts: home.hideBusinessCounts,
  };
}
