import React, { useState, useEffect, useMemo, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import HeroCarouselCard from './HeroCarouselCard';

const AUTO_ADVANCE_MS = 3000;
const TRANSITION_MS = 700;

// קרוסלת עסקים אינסופית בעמוד הבית.
// טכניקה: משכפלים את רשימת העסקים בסופה. כשמגיעים לתחילת ה"כפיל" — מבצעים איפוס
// ללא אנימציה למיקום המקורי, כך שהתנועה נראית רציפה לחלוטין ללא שטח ריק.
export default function HeroCarousel() {
    const { data: carouselRecords = [], isLoading: isLoadingRecords } = useQuery({
        queryKey: ['heroCarouselBusinesses'],
        queryFn: () => base44.entities.HeroCarouselBusiness.filter({ is_active: true }, 'order'),
        staleTime: 1000 * 60 * 5,
    });

    const { data: allBusinesses = [], isLoading: isLoadingBusinesses } = useQuery({
        queryKey: ['activeBusinesses'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }, undefined, 1000),
        staleTime: 1000 * 60 * 5,
    });

    const businesses = useMemo(() => {
        if (!carouselRecords.length || !allBusinesses.length) return [];
        return carouselRecords
            .map(rec => allBusinesses.find(b => b.id === rec.business_id))
            .filter(Boolean);
    }, [carouselRecords, allBusinesses]);

    const [visiblePerSlide, setVisiblePerSlide] = useState(4);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [withTransition, setWithTransition] = useState(true);
    const isAnimatingRef = useRef(false);

    // התאמה רספונסיבית של מספר הכרטיסים הנראים.
    // חשוב: עוקבים רק אחרי שינוי רוחב (לא גובה) כדי למנוע לולאת resize ב-Android tablets,
    // שם גלילה משנה את גובה ה-viewport (הסתרת address bar) ומפעילה את אירוע ה-resize.
    useEffect(() => {
        let lastWidth = window.innerWidth;
        const computeVisible = (w) => {
            if (w < 640) return 1;
            if (w < 1024) return 2;
            return 4;
        };
        setVisiblePerSlide(computeVisible(lastWidth));

        const onResize = () => {
            const w = window.innerWidth;
            if (w === lastWidth) return; // התעלמות משינוי גובה בלבד
            lastWidth = w;
            setVisiblePerSlide(prev => {
                const next = computeVisible(w);
                return next === prev ? prev : next;
            });
        };
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    const total = businesses.length;
    // משכפלים את כל העסקים פעם אחת כדי לאפשר תנועה מעגלית רציפה.
    const items = useMemo(() => (total > 0 ? [...businesses, ...businesses] : []), [businesses, total]);

    const goNext = () => {
        if (isAnimatingRef.current || total === 0) return;
        isAnimatingRef.current = true;
        setWithTransition(true);
        setCurrentIndex(prev => prev + 1);
    };

    const goPrev = () => {
        if (isAnimatingRef.current || total === 0) return;
        isAnimatingRef.current = true;

        // אם אנחנו במיקום 0 — קופצים בלי אנימציה למיקום total, ואז מזיזים אחורה עם אנימציה.
        if (currentIndex === 0) {
            setWithTransition(false);
            setCurrentIndex(total);
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    setWithTransition(true);
                    setCurrentIndex(total - 1);
                });
            });
        } else {
            setWithTransition(true);
            setCurrentIndex(prev => prev - 1);
        }
    };

    // אחרי כל אנימציה — אם הגענו לקצה ה"כפיל" (total), מאפסים בשקט ל-0.
    useEffect(() => {
        if (total === 0) return;
        const timer = setTimeout(() => {
            if (currentIndex >= total) {
                setWithTransition(false);
                setCurrentIndex(0);
            }
            isAnimatingRef.current = false;
        }, withTransition ? TRANSITION_MS : 50);
        return () => clearTimeout(timer);
    }, [currentIndex, total, withTransition]);

    // מעבר אוטומטי — כל 4 שניות זז עסק אחד.
    useEffect(() => {
        if (total <= visiblePerSlide) return;
        const t = setInterval(goNext, AUTO_ADVANCE_MS);
        return () => clearInterval(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [total, visiblePerSlide]);

    if (isLoadingRecords || isLoadingBusinesses) return null;
    if (!total) return null;

    const cardWidthPct = 100 / visiblePerSlide;
    const translatePct = currentIndex * cardWidthPct;

    // נקודות — כמספר העסקים (מספר ה"צעדים" המעגליים).
    const dotActive = ((currentIndex % total) + total) % total;
    const showControls = total > visiblePerSlide;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="w-full px-2 sm:px-4 mt-8 sm:mt-10 relative"
        >
            <div className="relative px-10 sm:px-12">
                {showControls && (
                    <>
                        <button
                            type="button"
                            onClick={goPrev}
                            aria-label="הקודם"
                            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 bg-white shadow-lg hover:shadow-xl border border-slate-200 hover:border-teal-300 rounded-full flex items-center justify-center text-slate-700 hover:text-teal-600 transition-all"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                        <button
                            type="button"
                            onClick={goNext}
                            aria-label="הבא"
                            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 bg-white shadow-lg hover:shadow-xl border border-slate-200 hover:border-teal-300 rounded-full flex items-center justify-center text-slate-700 hover:text-teal-600 transition-all"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                    </>
                )}

                {/* חלון התצוגה */}
                <div className="overflow-hidden">
                    <div
                        className="flex"
                        style={{
                            transform: `translateX(${translatePct}%)`,
                            transition: withTransition ? `transform ${TRANSITION_MS}ms ease-in-out` : 'none',
                        }}
                    >
                        {items.map((business, idx) => (
                            <div
                                key={`${business.id}-${idx}`}
                                className="flex-shrink-0 px-2"
                                style={{ width: `${cardWidthPct}%` }}
                            >
                                <HeroCarouselCard business={business} />
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* נקודות ניווט — אחת לכל עסק */}
            {showControls && (
                <div className="flex justify-center items-center gap-2 mt-4">
                    {Array.from({ length: total }).map((_, idx) => (
                        <button
                            key={idx}
                            type="button"
                            onClick={() => {
                                if (isAnimatingRef.current) return;
                                isAnimatingRef.current = true;
                                setWithTransition(true);
                                setCurrentIndex(idx);
                            }}
                            aria-label={`עבור לעסק ${idx + 1}`}
                            className={`transition-all rounded-full ${
                                idx === dotActive
                                    ? 'w-6 h-2 bg-teal-600'
                                    : 'w-2 h-2 bg-slate-300 hover:bg-slate-400'
                            }`}
                        />
                    ))}
                </div>
            )}
        </motion.div>
    );
}