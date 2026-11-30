import { coverOf } from '@/lib/topicCovers';
import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { createBusinessUrl } from '@/components/business/businessSlug';
import CustomBannerCard from './CustomBannerCard';
import { useIsMobile, useIsTablet } from '@/hooks/use-mobile';

// Card לבאנר מסוג עסק
function BusinessBannerCard({ business, bannerConfig, height }) {
    const ownImages = business.image_urls?.filter(Boolean) || [];
    const allImages = ownImages.length ? ownImages : [coverOf(business)];
    const showAll = bannerConfig?.show_all_images !== false && bannerConfig?.show_all_images !== 'false';
    const images = showAll ? allImages : allImages.slice(0, 1);
    const hideText = bannerConfig?.hide_business_text === true || bannerConfig?.hide_business_text === 'true';

    const [currentImg, setCurrentImg] = useState(0);
    const [entered, setEntered] = useState(false);

    useEffect(() => {
        if (images.length <= 1) return;
        const timer = setInterval(() => {
            setCurrentImg(prev => (prev + 1) % images.length);
        }, 3500);
        return () => clearInterval(timer);
    }, [images.length]);

    useEffect(() => {
        setEntered(true);
    }, []);

    const displayImage = images[currentImg] || null;

    const contentVariants = {
        hidden: { opacity: 0, y: 8 },
        visible: (delay) => ({ opacity: 1, y: 0, transition: { delay: delay * 0.4, duration: 0.25 } }),
    };

    const businessUrl = createBusinessUrl(business.id, business.name);

    return (
        <Link to={businessUrl} className="block relative rounded-2xl overflow-hidden shadow-lg group cursor-pointer" style={{ height }}>
            <AnimatePresence mode="wait">
                {displayImage ? (
                    <motion.img
                        key={currentImg}
                        src={displayImage}
                        alt={business.name}
                        initial={{ opacity: 0, scale: 1.06 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.9 }}
                        className="absolute inset-0 w-full h-full object-cover"
                    />
                ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-slate-700 to-slate-900" />
                )}
            </AnimatePresence>

            {!hideText && (
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
            )}

            <div className="relative z-10 flex flex-col justify-end h-full p-4 gap-1">
                {!hideText && (
                    <>
                        <motion.span
                            custom={0.1}
                            variants={contentVariants}
                            initial="hidden"
                            animate={entered ? "visible" : "hidden"}
                            className="text-[11px] font-bold text-teal-300 bg-teal-900/60 px-2 py-0.5 rounded-full w-fit mb-0.5"
                        >
                            ✨ עסק מומלץ
                        </motion.span>

                        <motion.h3
                            custom={0.5}
                            variants={contentVariants}
                            initial="hidden"
                            animate={entered ? "visible" : "hidden"}
                            className="text-white text-lg font-black leading-tight drop-shadow"
                        >
                            {business.name}
                        </motion.h3>

                        <motion.p
                            custom={0.85}
                            variants={contentVariants}
                            initial="hidden"
                            animate={entered ? "visible" : "hidden"}
                            className="text-white/75 text-xs leading-relaxed line-clamp-1"
                        >
                            {business.description}
                        </motion.p>
                    </>
                )}

                <motion.div
                    custom={1.2}
                    variants={contentVariants}
                    initial="hidden"
                    animate={entered ? "visible" : "hidden"}
                >
                    <span className="inline-flex items-center gap-1.5 bg-teal-500 group-hover:bg-teal-400 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-all shadow-md mt-1">
                        צפייה בעסק
                        <ArrowLeft className="w-3.5 h-3.5" />
                    </span>
                </motion.div>
            </div>
        </Link>
    );
}

export default function DoubleFeaturedBanners() {
    const isMobile = useIsMobile();
    const isTablet = useIsTablet();

    // גובה הבאנר לפי סוג המכשיר
    const bannerHeight = isMobile ? '160px' : isTablet ? '180px' : '200px';

    const { data: featuredBanners = [] } = useQuery({
        queryKey: ['featuredBannersEntity'],
        queryFn: () => base44.entities.FeaturedBanner.filter({ is_active: true }, 'order'),
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 10,
    });

    const businessIds = featuredBanners
        .filter(b => b.banner_type === 'business' && b.business_id)
        .map(b => b.business_id);

    const { data: bannerBusinesses = [] } = useQuery({
        queryKey: ['bannerBusinesses', businessIds.join(',')],
        queryFn: async () => {
            if (!businessIds.length) return [];
            const results = await Promise.all(
                businessIds.map(id => base44.entities.Business.filter({ id }, undefined, 1))
            );
            return results.flat().filter(Boolean);
        },
        enabled: businessIds.length > 0,
        staleTime: 1000 * 60 * 10,
        gcTime: 1000 * 60 * 20,
    });

    if (!featuredBanners.length) return null;

    const banners = featuredBanners.slice(0, 2);

    // במובייל עם 2 באנרים — מציגים קרוסלה (אחד בכל פעם)
    if (isMobile && banners.length > 1) {
        return (
            <div className="container mx-auto px-4 py-0">
                <MobileBannerCarousel
                    banners={banners}
                    bannerBusinesses={bannerBusinesses}
                    bannerHeight={bannerHeight}
                />
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {banners.map(banner => {
                    if (banner.banner_type === 'business') {
                        const business = bannerBusinesses.find(b => b.id === banner.business_id);
                        if (!business) return null;
                        return <BusinessBannerCard key={banner.id} business={business} bannerConfig={banner} height={bannerHeight} />;
                    }
                    const customBanner = { ...banner, description: banner.banner_description || '' };
                    return (
                        <div key={banner.id} style={{ height: bannerHeight }}>
                            <CustomBannerCard banner={customBanner} />
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// קרוסלה למובייל — מחליפה בין הבאנרים עם נקודות ניווט
function MobileBannerCarousel({ banners, bannerBusinesses, bannerHeight }) {
    const [active, setActive] = useState(0);

    useEffect(() => {
        const t = setInterval(() => setActive(p => (p + 1) % banners.length), 4000);
        return () => clearInterval(t);
    }, [banners.length]);

    const currentBanner = banners[active];

    const renderBanner = (banner) => {
        if (banner.banner_type === 'business') {
            const business = bannerBusinesses.find(b => b.id === banner.business_id);
            if (!business) return null;
            return <BusinessBannerCard key={banner.id} business={business} bannerConfig={banner} height={bannerHeight} />;
        }
        const customBanner = { ...banner, description: banner.banner_description || '' };
        return (
            <div key={banner.id} style={{ height: bannerHeight }}>
                <CustomBannerCard banner={customBanner} />
            </div>
        );
    };

    return (
        <div className="relative">
            <AnimatePresence mode="wait">
                <motion.div
                    key={active}
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    transition={{ duration: 0.35 }}
                >
                    {renderBanner(currentBanner)}
                </motion.div>
            </AnimatePresence>

            {/* נקודות ניווט */}
            <div className="flex justify-center gap-2 mt-2">
                {banners.map((_, i) => (
                    <button
                        key={i}
                        onClick={() => setActive(i)}
                        className={`w-2 h-2 rounded-full transition-all ${i === active ? 'bg-teal-500 w-4' : 'bg-slate-300'}`}
                    />
                ))}
            </div>
        </div>
    );
}