import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

// בודק אם הקישור חיצוני (מתחיל ב-http) או פנימי
const isExternal = (url) => /^https?:\/\//i.test(url || '');

export default function CustomBannerCard({ banner }) {
    const [showDescription, setShowDescription] = useState(false);
    const [entered, setEntered] = useState(false);

    useEffect(() => {
        const t = setTimeout(() => setEntered(true), 80);
        return () => clearTimeout(t);
    }, []);

    // מעבר אוטומטי בין כותרת לתיאור כל 3 שניות (כמו בבאנר עסק)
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

    const content = (
        <>
            {/* Image - on the right */}
            <div className="relative w-2/5 flex-shrink-0 overflow-hidden bg-slate-900">
                {banner.image_url ? (
                    <img
                        src={banner.image_url}
                        alt={banner.title}
                        className="absolute inset-0 w-full h-full object-cover md:object-contain"
                    />
                ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-slate-700 to-slate-900" />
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

    // ללא קישור — תצוגה בלבד
    if (!hasLink) {
        return <div className={wrapperClass}>{content}</div>;
    }

    // קישור חיצוני
    if (banner.link_type === 'external' || isExternal(banner.link_url)) {
        return (
            <a
                href={banner.link_url}
                target="_blank"
                rel="noopener noreferrer"
                className={`${wrapperClass} cursor-pointer`}
            >
                {content}
            </a>
        );
    }

    // קישור פנימי
    return (
        <Link to={banner.link_url} className={`${wrapperClass} cursor-pointer`}>
            {content}
        </Link>
    );
}