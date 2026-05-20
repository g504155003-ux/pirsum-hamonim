import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

// בודק אם הקישור חיצוני (מתחיל ב-http) או פנימי
const isExternal = (url) => /^https?:\/\//i.test(url || '');

// מחזיר מערך תמונות בפורמט אחיד (תמיכה לאחור ל-image_url בודד)
const getImages = (banner) => {
    if (banner.image_urls?.length) return banner.image_urls.filter(Boolean);
    if (banner.image_url) return [banner.image_url];
    return [];
};

export default function CustomBannerCard({ banner }) {
    const images = getImages(banner);
    const [currentImg, setCurrentImg] = useState(0);
    const [showDescription, setShowDescription] = useState(false);
    const [entered, setEntered] = useState(false);

    useEffect(() => {
        const t = setTimeout(() => setEntered(true), 80);
        return () => clearTimeout(t);
    }, []);

    // מעבר בין תמונות כל 3.5 שניות (רק אם יש יותר מאחת)
    useEffect(() => {
        if (images.length <= 1) return;
        const t = setInterval(() => setCurrentImg(p => (p + 1) % images.length), 3500);
        return () => clearInterval(t);
    }, [images.length]);

    // מעבר אוטומטי בין כותרת לתיאור כל 3 שניות
    useEffect(() => {
        if (!banner.description) return;
        const t = setInterval(() => setShowDescription(p => !p), 3000);
        return () => clearInterval(t);
    }, [banner.description]);

    const v = {
        hidden: { opacity: 0, y: 16 },
        visible: (d) => ({ opacity: 1, y: 0, transition: { delay: d, duration: 0.5, ease: "easeOut" } }),
    };

    const hasLink = banner.link_type && banner.link_type !== 'none' && banner.link_url;
    const ctaText = banner.cta_text || 'פרטים נוספים';
    const hasSingleImage = images.length === 1;

    const content = (
        <>
            {/* Image - on the right */}
            <div className="relative w-2/5 flex-shrink-0 overflow-hidden bg-slate-900">
                {images.length === 0 && (
                    <div className="absolute inset-0 bg-gradient-to-br from-slate-700 to-slate-900" />
                )}
                {hasSingleImage ? (
                    <motion.img
                        src={images[0]}
                        alt={banner.title}
                        animate={{ scale: [1, 1.08, 1] }}
                        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute inset-0 w-full h-full object-cover md:object-contain"
                    />
                ) : (
                    <AnimatePresence initial={false} mode="wait">
                        <motion.img
                            key={currentImg}
                            src={images[currentImg]}
                            alt={banner.title}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.85 }}
                            className="absolute inset-0 w-full h-full object-cover md:object-contain"
                        />
                    </AnimatePresence>
                )}
            </div>

            {/* Text content - on the left */}
            <div className="flex-grow bg-slate-900 flex flex-col justify-between p-2 md:p-4 md:gap-2 overflow-hidden">
                <div className="relative w-full h-[32px] md:h-[60px] overflow-hidden">
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={showDescription ? 'desc' : 'title'}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.3 }}
                            className="absolute inset-0"
                        >
                            {!showDescription ? (
                                <h3 className="text-white text-xs md:text-lg font-black leading-tight line-clamp-2">
                                    {banner.title}
                                </h3>
                            ) : (
                                <p className="text-white/80 text-[10px] md:text-sm line-clamp-2 md:line-clamp-3 leading-tight md:leading-relaxed">
                                    {banner.description || banner.title}
                                </p>
                            )}
                        </motion.div>
                    </AnimatePresence>
                </div>

                {hasLink && (
                    <motion.div custom={1.2} variants={v} initial="hidden" animate={entered ? "visible" : "hidden"} className="flex-shrink-0 mt-auto md:mt-0">
                        <span className="inline-flex items-center gap-1 bg-teal-500 hover:bg-teal-400 text-white text-[9px] md:text-xs font-bold px-1.5 py-0.5 md:px-3 md:py-1.5 rounded-lg md:rounded-xl shadow">
                            {ctaText} <ArrowLeft className="w-3 h-3 md:w-3.5 md:h-3.5" />
                        </span>
                    </motion.div>
                )}
            </div>
        </>
    );

    const wrapperClass = "relative rounded-2xl overflow-hidden shadow-md group flex flex-row-reverse h-20 sm:h-24 md:h-full";

    if (!hasLink) {
        return <div className={wrapperClass}>{content}</div>;
    }

    if (banner.link_type === 'external' || isExternal(banner.link_url)) {
        return (
            <a href={banner.link_url} target="_blank" rel="noopener noreferrer" className={`${wrapperClass} cursor-pointer`}>
                {content}
            </a>
        );
    }

    return (
        <Link to={banner.link_url} className={`${wrapperClass} cursor-pointer`}>
            {content}
        </Link>
    );
}