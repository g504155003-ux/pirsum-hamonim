import React, { useEffect, useRef } from 'react';
import { LayoutGrid, ChevronLeft } from 'lucide-react';
import CategorySidebar from './CategorySidebar';

/**
 * MobileCategoryRail
 * Mobile/tablet-only (<lg): a narrow sticky category rail on the right side.
 * - Open: narrow sticky column beside a 1-column business grid.
 * - Collapsed: a small sticky handle tab on the right-middle that reopens the rail.
 * Collapses automatically when the user scrolls past the bottom of the rail
 * (IntersectionObserver on a sentinel at the rail's bottom).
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
    const sentinelRef = useRef(null);
    const armedRef = useRef(true);

    // Collapse when the rail's bottom sentinel leaves the viewport upward.
    useEffect(() => {
        if (collapsed) return;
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
    }, [collapsed, onCollapsedChange]);

    const handleReopen = () => {
        armedRef.current = false;
        onCollapsedChange(false);
        onReopen?.();
        // Re-arm after the smooth scroll back to results settles.
        setTimeout(() => { armedRef.current = true; }, 700);
    };

    if (collapsed) {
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
        <div className="lg:hidden shrink-0 w-44 md:w-60 self-start">
            <div className="sticky top-20">
                <CategorySidebar
                    mainCategoryMap={mainCategoryMap}
                    iconMap={iconMap}
                    selectedValues={selectedValues}
                    onChange={onChange}
                />
            </div>
            <div ref={sentinelRef} className="h-px w-full" aria-hidden="true" />
        </div>
    );
}