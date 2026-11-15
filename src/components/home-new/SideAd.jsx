import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import EasyClickBanner from '@/components/home/EasyClickBanner';
import { BANNER_SETTING_KEY } from '@/components/home/HomeBanners';
import { EASYCLICK_BANNER_URL } from '@/lib/externalBanner';

// The home page's paid placement, moved from the wide strip under the search to a narrow, tall column on the left (Figma 331:243).
// Shown only while the admin's Easy-click switch is on (same setting as HomeBanners); otherwise the page keeps its normal width.

export function useSideAd() {
  const { data: setting } = useQuery({
    queryKey: ['bannerDisplaySetting', BANNER_SETTING_KEY],
    queryFn: async () => {
      const rows = await base44.entities.BannerDisplaySetting.filter({ key: BANNER_SETTING_KEY });
      return rows[0] || null;
    },
    staleTime: 1000 * 60,
  });
  if (!setting?.use_external_banner) return null;
  return { scriptUrl: setting.script_url || EASYCLICK_BANNER_URL };
}

// Absolute layer over the page sections: a 234px column at the left edge of the 1480px grid, with a sticky card inside.
export default function SideAd({ ad }) {
  if (!ad) return null;
  return (
    <div aria-label="פרסום" className="pointer-events-none absolute inset-0 hidden xl:block">
      <div className="mx-auto h-full max-w-[1480px] px-6">
        <aside className="pointer-events-auto h-full w-[234px] pt-6">
          <div className="sticky top-[112px] min-h-[600px] overflow-hidden rounded-[var(--ds-r-lg)] bg-white shadow-[var(--ds-shadow-card)] [&_.container]:p-0">
            <EasyClickBanner scriptUrl={ad.scriptUrl} />
          </div>
        </aside>
      </div>
    </div>
  );
}
