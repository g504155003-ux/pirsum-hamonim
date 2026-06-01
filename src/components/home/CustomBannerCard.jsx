import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
    BANNER_DESIGN_DEFAULTS,
    TITLE_SIZE_CLASSES,
    DESCRIPTION_SIZE_CLASSES,
} from '@/components/admin/bannerDesignDefaults';

// בודק אם הקישור חיצוני (מתחיל ב-http) או פנימי
const isExternal = (url) => /^https?:\/\//i.test(url || '');

// מחזיר מערך תמונות בפורמט אחיד (תמיכה לאחור ל-image_url בודד)
const getImages = (banner) => {
    if (banner.image_urls?.length) return banner.image_urls.filter(Boolean);
    if (banner.image_url) return [banner.image_url];
    return [];
};

// בונה סגנון רקע מהגדרות הבאנר
const getBackgroundStyle = (banner) => {
    const type = banner.background_type || BANNER_DESIGN_DEFAULTS.background_type;
    const c1 = banner.background_color || BANNER_DESIGN_DEFAULTS.background_color;
    const c2 = banner.background_color_2 || BANNER_DESIGN_DEFAULTS.background_color_2;
    if (type === 'gradient') {
        return { background: `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)` };
    }
    return { backgroundColor: c1 };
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

    const backgroundStyle = getBackgroundStyle(banner);
    const titleFontFamily = banner.title_font_family || BANNER_DESIGN_DEFAULTS.title_font_family;
    const titleFontSize = banner.title_font_size || BANNER_DESIGN_DEFAULTS.title_font_size;
    const titleColor = banner.title_color || BANNER_DESIGN_DEFAULTS.title_color;
    const descFontFamily = banner.description_font_family || BANNER_DESIGN_DEFAULTS.description_font_family;
    const descFontSize = banner.description_font_size || BANNER_DESIGN_DEFAULTS.description_font_size;
    const descColor = banner.description_color || BANNER_DESIGN_DEFAULTS.description_color;

    const content = (
        <>
            {/* Image - on the right */}
            <div className="relative w-2/5 flex-shrink-0 overflow-hidden" style={backgroundStyle}>
                {images.length === 0 && (
                    <div className="absolute inset-0 opacity-50" style={backgroundStyle} />
                )}
                {hasSingleImage ? (
                    <motion.img
                        src={images[0]}
                        alt={banner.title}
                        animate={{ scale: [1, 1.08, 1] }}
                        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute inset-0 w-full h-full object-cover object-center"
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
                            className="absolute inset-0 w-full h-full object-cover object-center"
                        />
                    </AnimatePresence>
                )}
            </div>

            {/* Text content - on the left */}
            <div className="relative flex-grow flex flex-col justify-between p-2 md:p-4 md:gap-2 overflow-hidden" style={backgroundStyle}>
                <div className="relative w-full h-[24px] md:h-[60px] overflow-hidden">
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
                                <h3
                                    className={`${TITLE_SIZE_CLASSES[titleFontSize]} font-black leading-tight line-clamp-2`}
                                    style={{ color: titleColor, fontFamily: `'${titleFontFamily}', sans-serif` }}
                                >
                                    {banner.title}
                                </h3>
                            ) : (
                                <p
                                    className={`${DESCRIPTION_SIZE_CLASSES[descFontSize]} line-clamp-2 md:line-clamp-3 leading-tight md:leading-relaxed`}
                                    style={{ color: descColor, fontFamily: `'${descFontFamily}', sans-serif` }}
                                >
                                    {banner.description || banner.title}
                                </p>
                            )}
                        </motion.div>
                    </AnimatePresence>
                </div>

                {hasLink && (
                    <motion.div custom={1.2} variants={v} initial="hidden" animate={entered ? "visible" : "hidden"} className="flex-shrink-0 absolute bottom-1 left-1 md:static md:mt-0">
                        <span className="inline-flex items-center gap-0.5 bg-teal-500 hover:bg-teal-400 text-white text-[8px] md:text-xs font-bold px-1 py-0.5 md:px-3 md:py-1.5 rounded md:rounded-xl shadow">
                            {ctaText} <ArrowLeft className="w-2 h-2 md:w-3.5 md:h-3.5" />
                        </span>
                    </motion.div>
                )}
            </div>
        </>
    );

    const wrapperClass = "relative rounded-2xl overflow-hidden shadow-md group flex flex-row-reverse h-full";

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