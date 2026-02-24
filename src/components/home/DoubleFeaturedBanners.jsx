import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function FeaturedBannerCard({ business }) {
    if (!business) return null;

    const images = business.image_urls?.filter(Boolean) || [];
    const [currentImg, setCurrentImg] = useState(0);

    useEffect(() => {
        if (images.length <= 1) return;
        const timer = setInterval(() => {
            setCurrentImg(prev => (prev + 1) % images.length);
        }, 3500);
        return () => clearInterval(timer);
    }, [images.length]);

    const displayImage = images[currentImg] || null;

    return (
        <div className="relative rounded-2xl overflow-hidden shadow-md h-full min-h-[220px] group">
            {/* Background Image with animation */}
            <AnimatePresence mode="wait">
                {displayImage ? (
                    <motion.img
                        key={currentImg}
                        src={displayImage}
                        alt={business.name}
                        initial={{ opacity: 0, scale: 1.04 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.8 }}
                        className="absolute inset-0 w-full h-full object-cover"
                    />
                ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-slate-700 to-slate-900" />
                )}
            </AnimatePresence>

            {/* Dark overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />

            {/* Content */}
            <div className="relative z-10 flex flex-col justify-end h-full p-5 min-h-[220px]">
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                >
                    <span className="text-xs font-bold text-teal-300 bg-teal-900/60 px-2 py-0.5 rounded-full mb-2 inline-block">
                        ✨ עסק מומלץ
                    </span>
                    <h3 className="text-white text-xl font-black mb-1 leading-tight drop-shadow">
                        {business.name}
                    </h3>
                    <p className="text-white/80 text-sm leading-relaxed line-clamp-2 mb-3">
                        {business.description}
                    </p>
                    <Link
                        to={createPageUrl('Business') + `?id=${business.id}&name=${encodeURIComponent((business.name || '').replace(/\s+/g, '-'))}`}
                        className="inline-flex items-center gap-2 bg-teal-500 hover:bg-teal-400 text-white text-sm font-bold px-4 py-2 rounded-xl transition-all group-hover:gap-3 shadow-lg"
                    >
                        צפייה בעסק
                        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
                    </Link>
                </motion.div>
            </div>
        </div>
    );
}

export default function DoubleFeaturedBanners() {
    const { data: settings = [] } = useQuery({
        queryKey: ['featuredBannersSettings'],
        queryFn: () => base44.entities.SystemSetting.filter({ key: 'featured_banners' }),
        staleTime: 1000 * 60 * 5,
    });

    const { data: allBusinesses = [] } = useQuery({
        queryKey: ['activeBusinessesForBanners'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }),
        staleTime: 1000 * 60 * 5,
    });

    if (!settings.length || !allBusinesses.length) return null;

    let bannerIds = [];
    try {
        bannerIds = JSON.parse(settings[0].value || '[]');
    } catch {
        return null;
    }

    const bannerBusinesses = bannerIds
        .map(id => allBusinesses.find(b => b.id === id))
        .filter(Boolean)
        .slice(0, 2);

    if (bannerBusinesses.length === 0) return null;

    return (
        <div className="container mx-auto px-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {bannerBusinesses.map(business => (
                    <FeaturedBannerCard key={business.id} business={business} />
                ))}
            </div>
        </div>
    );
}