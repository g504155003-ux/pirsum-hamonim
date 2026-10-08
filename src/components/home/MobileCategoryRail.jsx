import React, { useEffect, useRef } from 'react';
import { LayoutGrid, ChevronLeft } from 'lucide-react';
import CategorySidebar from './CategorySidebar';
import { useIsMobile } from '@/hooks/use-mobile';

/**
 * MobileCategoryRail
 * פס קטגוריות דביק מימין, מוצג במובייל ובטאבלט בלבד (lg:hidden).
 * - מובייל (<768px): נשאר פתוח בתחילת הגלילה; לאחר שעוברים את תחתיתו הוא
 *   מתכווץ ללשונית דביקה בצד הימני, והכרטיסיות נפרסות על כל רוחב המסך.
 *   לחיצה על הלשונית פותחת מחדש וגוללת חזרה לתחילת התוצאות.
 * - טאבלט (768px–1023px): נשאר דביק ופתוח תמיד, ללא קריסה.
 */
export default function MobileCategoryRail({
    mainCategoryMap,
    iconMap,
    selectedValues,
    onChange,
    collapsed,
    onCollapsedChange,
    onReopen,
}) {
    const isMobile = useIsMobile();
    const sentinelRef = useRef(null);
    const armedRef = useRef(true);

    // קריסה אוטומטית רק במובייל: כאשר תחתית הפס עוזבת את המסך כלפי מעלה.
    useEffect(() => {
        if (!isMobile || collapsed) return;
        const el = sentinelRef.current;
        if (!el) return;
        const observer = new IntersectionObserver(
            (entries) => {
                const e = entries[0];
                if (!e.isIntersecting && e.boundingClientRect.top < 0 && armedRef.current) {
                    onCollapsedChange(true);
                }
            },
            { root: null, threshold: 0 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [isMobile, collapsed, onCollapsedChange]);

    const handleReopen = () => {
        armedRef.current = false;
        onCollapsedChange(false);
        onReopen?.();
        // הפעלה מחדש של מנגנון הקריסה לאחר שהגלילה החלקה מסתיימת.
        setTimeout(() => { armedRef.current = true; }, 700);
    };

    // בטאבלט (או בכל מסך לא-מובייל) לעולם לא מציגים מצב מכווץ.
    const showCollapsed = isMobile && collapsed;

    if (showCollapsed) {
        return (
            <button
                type="button"
                onClick={handleReopen}
                className="lg:hidden fixed right-0 top-1/2 -translate-y-1/2 z-40 bg-teal-600 text-white rounded-l-2xl shadow-xl px-2 py-4 flex flex-col items-center gap-2 hover:bg-teal-700 active:scale-95 transition-all"
                aria-label="פתח קטגוריות"
            >
                <LayoutGrid className="w-5 h-5" />
                <span className="text-[10px] font-bold [writing-mode:vertical-rl] leading-none tracking-wide">קטגוריות</span>
                <ChevronLeft className="w-4 h-4" />
            </button>
        );
    }

    return (
        <div className="lg:hidden shrink-0 w-40 md:w-60 self-start md:self-stretch">
            <div className="sticky top-20 md:top-24">
                <CategorySidebar
                    mainCategoryMap={mainCategoryMap}
                    iconMap={iconMap}
                    selectedValues={selectedValues}
                    onChange={onChange}
                />
            </div>
            {/* זקיף לזיהוי יציאת תחתית הפס מהמסך (מובייל בלבד) */}
            <div ref={sentinelRef} className="h-px w-full" aria-hidden="true" />
        </div>
    );
}