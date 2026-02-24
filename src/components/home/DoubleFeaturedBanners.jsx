import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function FeaturedBannerCard({ business }) {
    const images = business.image_urls?.filter(Boolean) || [];
    const [currentImg, setCurrentImg] = useState(0);
    const [entered, setEntered] = useState(false);

    // Cycle images every 3.5s
    useEffect(() => {
        if (images.length <= 1) return;
        const timer = setInterval(() => {
            setCurrentImg(prev => (prev + 1) % images.length);
        }, 3500);
        return () => clearInterval(timer);
    }, [images.length]);

    // Trigger sequential content animation on mount
    useEffect(() => {
        const t = setTimeout(() => setEntered(true), 100);
        return () => clearTimeout(t);
    }, []);

    const displayImage = images[currentImg] || null;

    const contentVariants = {
        hidden: { opacity: 0, y: 14 },
        visible: (delay) => ({ opacity: 1, y: 0, transition: { delay, duration: 0.45 } }),
    };

    return (
        <div className="relative rounded-2xl overflow-hidden shadow-lg group" style={{ height: '200px' }}>
            {/* Background image with fade+scale */}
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

            {/* Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />

            {/* Sequential animated content */}
            <div className="relative z-10 flex flex-col justify-end h-full p-4 gap-1">
                {/* 1. Badge */}
                <motion.span
                    custom={0.1}
                    variants={contentVariants}
                    initial="hidden"
                    animate={entered ? "visible" : "hidden"}
                    className="text-[11px] font-bold text-teal-300 bg-teal-900/60 px-2 py-0.5 rounded-full w-fit mb-0.5"
                >
                    ✨ עסק מומלץ
                </motion.span>

                {/* 2. Name */}
                <motion.h3
                    custom={0.5}
                    variants={contentVariants}
                    initial="hidden"
                    animate={entered ? "visible" : "hidden"}
                    className="text-white text-lg font-black leading-tight drop-shadow"
                >
                    {business.name}
                </motion.h3>

                {/* 3. Description */}
                <motion.p
                    custom={0.85}
                    variants={contentVariants}
                    initial="hidden"
                    animate={entered ? "visible" : "hidden"}
                    className="text-white/75 text-xs leading-relaxed line-clamp-1"
                >
                    {business.description}
                </motion.p>

                {/* 4. CTA */}
                <motion.div
                    custom={1.2}
                    variants={contentVariants}
                    initial="hidden"
                    animate={entered ? "visible" : "hidden"}
                >
                    <Link
                        to={createPageUrl('Business') + `?id=${business.id}&name=${encodeURIComponent((business.name || '').replace(/\s+/g, '-'))}`}
                        className="inline-flex items-center gap-1.5 bg-teal-500 hover:bg-teal-400 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-all shadow-md mt-1"
                    >
                        צפייה בעסק
                        <ArrowLeft className="w-3.5 h-3.5" />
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
        <div className="container mx-auto px-4 py-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {bannerBusinesses.map(business => (
                    <FeaturedBannerCard key={business.id} business={business} />
                ))}
            </div>
        </div>
    );
}