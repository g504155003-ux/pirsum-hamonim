import React, { useEffect, useRef, useState } from 'react';
import { LayoutGrid, ChevronDown } from 'lucide-react';
import { useCategoryTree, openCategoryPanel } from './useCategoryTree';

// Home: a prominent "כל התחומים" block right under the hero search. Once it scrolls out of view,
// the same button floats at the bottom of the screen so the panel is always one tap away.
export default function CategoryStrip() {
  const { supers } = useCategoryTree();
  const anchorRef = useRef(null);
  const [floating, setFloating] = useState(false);

  useEffect(() => {
    const el = anchorRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([entry]) => {
      // show the floating button only after the block has gone off the TOP of the screen
      setFloating(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [supers.length]);

  if (!supers.length) return null;

  return (
    <>
      <div ref={anchorRef} className="ds-root border-b border-[var(--ds-border-soft)] bg-white" dir="rtl">
        <div className="mx-auto flex max-w-[1240px] flex-col items-center gap-3 px-4 py-5 text-center sm:flex-row sm:justify-between sm:text-start lg:px-6">
          <p className="text-[17px] font-bold text-[var(--ds-blue)]">מחפשים תחום מסוים? אפשר לדפדף בכל התחומים</p>
          <button
            type="button"
            onClick={openCategoryPanel}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--ds-yellow)] px-7 text-[16px] font-black text-[var(--ds-blue)] shadow-sm transition-transform hover:scale-[1.03]"
          >
            <LayoutGrid className="h-5 w-5" />
            כל התחומים
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {floating && (
        <button
          type="button"
          onClick={openCategoryPanel}
          aria-label="פתיחת כל התחומים"
          className="ds-root fixed left-1/2 z-40 inline-flex h-12 -translate-x-1/2 items-center gap-2 rounded-full bg-[var(--ds-yellow)] px-6 text-[16px] font-black text-[var(--ds-blue)] shadow-[0_8px_24px_rgba(17,69,122,0.25)] transition-transform hover:scale-105 bottom-[calc(80px+env(safe-area-inset-bottom,0px))] md:bottom-6"
        >
          <LayoutGrid className="h-5 w-5" />
          כל התחומים
        </button>
      )}
    </>
  );
}
