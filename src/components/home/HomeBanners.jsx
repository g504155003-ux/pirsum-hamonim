import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import DoubleFeaturedBanners from './DoubleFeaturedBanners';
import EasyClickBanner from './EasyClickBanner';
import { EASYCLICK_BANNER_URL } from '@/lib/externalBanner';

export const BANNER_SETTING_KEY = 'home_banners';

/**
 * בוחר מה יוצג באזור הבאנרים בדף הבית:
 * מתג Easy-click פעיל → הבאנר החיצוני; כבוי → שני הבאנרים הקיימים.
 */
export default function HomeBanners() {
    const { data: setting } = useQuery({
        queryKey: ['bannerDisplaySetting', BANNER_SETTING_KEY],
        queryFn: async () => {
            const rows = await base44.entities.BannerDisplaySetting.filter({ key: BANNER_SETTING_KEY });
            return rows[0] || null;
        },
        staleTime: 1000 * 60,
    });

    if (setting?.use_external_banner) {
        return <EasyClickBanner scriptUrl={setting.script_url || EASYCLICK_BANNER_URL} />;
    }

    return <DoubleFeaturedBanners />;
}