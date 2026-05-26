import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import HeroCarouselCard from './HeroCarouselCard';

const AUTO_ADVANCE_MS = 4000;

// קרוסלת עסקים בעמוד הבית.
// - 4 עסקים בו-זמנית בדסקטופ (2 בטאבלט, 1 במובייל).
// - מעבר אוטומטי כל 4 שניות — עסק אחד בכל פעם.
// - חצים בשני הצדדים.
// - נקודות (dots) בתחתית כמספר ה"עמודים" (כל עמוד מציג סלייד עוקב של עסקים).
export default function HeroCarousel() {
    // בחירת העסקים שמופיעים בקרוסלה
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

    const [currentIndex, setCurrentIndex] = useState(0);
    const [visiblePerSlide, setVisiblePerSlide] = useState(4);

    // התאמה רספונסיבית של מספר הכרטיסים הנראים
    useEffect(() => {
        const updateVisible = () => {
            if (window.innerWidth < 640) setVisiblePerSlide(1);
            else if (window.innerWidth < 1024) setVisiblePerSlide(2);
            else setVisiblePerSlide(4);
        };
        updateVisible();
        window.addEventListener('resize', updateVisible);
        return () => window.removeEventListener('resize', updateVisible);
    }, []);

    // מספר ה"מיקומים" האפשריים של הקרוסלה — בכל מיקום זזים בעסק אחד
    const maxIndex = Math.max(0, businesses.length - visiblePerSlide);

    // מעבר אוטומטי — כל 4 שניות זז עסק אחד
    useEffect(() => {
        if (businesses.length <= visiblePerSlide) return;
        const t = setInterval(() => {
            setCurrentIndex(prev => (prev >= maxIndex ? 0 : prev + 1));
        }, AUTO_ADVANCE_MS);
        return () => clearInterval(t);
    }, [businesses.length, visiblePerSlide, maxIndex]);

    // ודא ש-currentIndex לא חורג כשמשתנה גודל מסך
    useEffect(() => {
        if (currentIndex > maxIndex) setCurrentIndex(0);
    }, [maxIndex, currentIndex]);

    if (isLoadingRecords || isLoadingBusinesses) return null;
    if (!businesses.length) return null;

    const handleNext = () => {
        setCurrentIndex(prev => (prev >= maxIndex ? 0 : prev + 1));
    };
    const handlePrev = () => {
        setCurrentIndex(prev => (prev <= 0 ? maxIndex : prev - 1));
    };

    const cardWidthPct = 100 / visiblePerSlide;
    // ב-RTL הקרוסלה זזה ימינה מבחינה לוגית, אבל translateX(-X%) זז שמאלה בקואורדינטות.
    // עם dir="rtl" המערך מסודר מימין-לשמאל, translateX(-X%) מזיז את העסקים החדשים פנימה מצד שמאל.
    const translatePct = currentIndex * cardWidthPct;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="max-w-6xl mx-auto mt-8 sm:mt-10 relative"
        >
            <div className="relative px-10 sm:px-12">
                {/* חץ ימין — קודם */}
                <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="הקודם"
                    className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 bg-white shadow-lg hover:shadow-xl border border-slate-200 hover:border-teal-300 rounded-full flex items-center justify-center text-slate-700 hover:text-teal-600 transition-all"
                >
                    <ChevronRight className="w-5 h-5" />
                </button>

                {/* חץ שמאל — הבא */}
                <button
                    type="button"
                    onClick={handleNext}
                    aria-label="הבא"
                    className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-10 sm:h-10 bg-white shadow-lg hover:shadow-xl border border-slate-200 hover:border-teal-300 rounded-full flex items-center justify-center text-slate-700 hover:text-teal-600 transition-all"
                >
                    <ChevronLeft className="w-5 h-5" />
                </button>

                {/* חלון התצוגה */}
                <div className="overflow-hidden">
                    <div
                        className="flex transition-transform duration-700 ease-in-out"
                        style={{ transform: `translateX(-${translatePct}%)` }}
                    >
                        {businesses.map((business) => (
                            <div
                                key={business.id}
                                className="flex-shrink-0 px-2"
                                style={{ width: `${cardWidthPct}%` }}
                            >
                                <HeroCarouselCard business={business} />
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* נקודות ניווט */}
            {maxIndex > 0 && (
                <div className="flex justify-center items-center gap-2 mt-4">
                    {Array.from({ length: maxIndex + 1 }).map((_, idx) => (
                        <button
                            key={idx}
                            type="button"
                            onClick={() => setCurrentIndex(idx)}
                            aria-label={`עבור לשקופית ${idx + 1}`}
                            className={`transition-all rounded-full ${
                                idx === currentIndex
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