import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import EasyClickBanner from '@/components/home/EasyClickBanner';
import { BANNER_SETTING_KEY } from '@/components/home/HomeBanners';
import { EASYCLICK_PROMO_BANNER_URL } from '@/lib/externalBanner';

// The home page's paid placement, moved from the wide strip under the search to a narrow, tall column on the left (Figma 331:243).
// Shown only while the admin's Easy-click switch is on (same setting as HomeBanners); otherwise the page keeps its normal width.

export function usePromoColumn() {
  const { data: setting } = useQuery({
    queryKey: ['bannerDisplaySetting', BANNER_SETTING_KEY],
    queryFn: async () => {
      const rows = await base44.entities.BannerDisplaySetting.filter({ key: BANNER_SETTING_KEY });
      return rows[0] || null;
    },
    staleTime: 1000 * 60,
  });
  if (!setting?.use_external_banner) return null;
  // לעמודת הצד יש מיקום Easy-click משל עצמה (slot=story); ה-script_url שבהגדרה שייך לבאנר העליון.
  return { scriptUrl: EASYCLICK_PROMO_BANNER_URL };
}

// Absolute layer over the page sections: a 234px column at the left edge of the 1480px grid.
// The card starts 20px below the top of the opening and stays there while scrolling (sticky),
// running down to 20px above the bottom of the screen.
function useStickyTop(ref) {
  const [top, setTop] = useState(151);
  useEffect(() => {
    const update = () => {
      const header = document.querySelector('header');
      const headerH = header ? header.getBoundingClientRect().height : 0;
      const layerTop = ref.current ? ref.current.getBoundingClientRect().top + window.scrollY : 0;
      setTop(Math.max(headerH, layerTop) + 20);
    };
    update();
    // the strips above the page (header, ticker) load after mount — re-measure when anything above moves
    const ro = new ResizeObserver(update);
    const header = document.querySelector('header');
    if (header) ro.observe(header);
    if (ref.current?.parentElement) ro.observe(ref.current.parentElement);
    const timers = [300, 1000, 2500].map((ms) => setTimeout(update, ms));
    window.addEventListener('resize', update);
    return () => { ro.disconnect(); timers.forEach(clearTimeout); window.removeEventListener('resize', update); };
  }, [ref]);
  return top;
}

export default function PromoColumn({ ad }) {
  const layerRef = useRef(null);
  const top = useStickyTop(layerRef);
  if (!ad) return null;
  return (
    <div ref={layerRef} className="pointer-events-none absolute inset-0 hidden xl:block">
      <div className="mx-auto h-full max-w-[1480px] px-6">
        <aside className="pointer-events-auto ms-auto h-full w-[234px] pt-5">
          <div style={{ top, height: `calc(100vh - ${top + 20}px)` }} className="sticky overflow-hidden rounded-[var(--ds-r-lg)] bg-white shadow-[var(--ds-shadow-card)] [&_.container]:p-0 [&_img]:max-w-full [&_img]:h-auto [&_iframe]:max-w-full">
            <EasyClickBanner scriptUrl={ad.scriptUrl} />
          </div>
        </aside>
      </div>
    </div>
  );
}