import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { isBusinessSubscriptionActive } from '@/lib/businessSubscriptionUtils';

// The category tree used by every "all categories" surface (header menu, home strip, panel, side menu):
// only super-categories and sub-categories that have at least one active, paid-up business.

export const toSlug = (name) => name.trim().replace(/\s+/g, '-');
export const superUrl = (superName) => `/category/${toSlug(superName)}`;
export const subUrl = (superName, subName) => `/category/${toSlug(superName)}/${encodeURIComponent(toSlug(subName))}`;

export function useCategoryTree() {
  const { data: raw = [], isLoading: l1 } = useQuery({
    queryKey: ['megaMenuSuperCats'],
    queryFn: () => base44.entities.SuperCategory.list('order', 50),
    staleTime: 60000,
  });
  const { data: businesses = [], isLoading: l2 } = useQuery({
    queryKey: ['megaMenuActiveBusinesses'],
    queryFn: () => base44.entities.Business.filter({ is_active: true }, undefined, 1000),
    staleTime: 60000,
  });

  const supers = useMemo(() => {
    const activeSupers = new Set();
    const activeSubs = {};
    const counts = {};
    (businesses || []).filter(isBusinessSubscriptionActive).forEach((b) => {
      const main = b.main_category?.trim();
      if (!main) return;
      activeSupers.add(main);
      counts[main] = (counts[main] || 0) + 1;
      const sub = b.sub_category?.trim();
      if (sub) (activeSubs[main] = activeSubs[main] || new Set()).add(sub);
    });
    return (raw || [])
      .filter((sc) => sc?.name && activeSupers.has(sc.name.trim()))
      .map((sc) => {
        const name = sc.name.trim();
        return {
          id: sc.id,
          name,
          icon: sc.icon,
          count: counts[name] || 0,
          subs: (sc.sub_categories || []).filter((s) => s?.name && activeSubs[name]?.has(s.name.trim())).map((s) => ({ name: s.name.trim() })),
        };
      });
  }, [raw, businesses]);

  return { supers, isLoading: l1 || l2 };
}

// Height of the sticky site header, so things can stick right under it
export function useHeaderHeight() {
  const [h, setH] = useState(0);
  useEffect(() => {
    const measure = () => setH(Math.round(document.querySelector('header')?.getBoundingClientRect().height || 0));
    measure();
    const t = setTimeout(measure, 600);
    window.addEventListener('resize', measure);
    return () => { clearTimeout(t); window.removeEventListener('resize', measure); };
  }, []);
  return h;
}

export const OPEN_CATEGORY_PANEL = 'open-category-panel';
export const openCategoryPanel = () => window.dispatchEvent(new CustomEvent(OPEN_CATEGORY_PANEL));
