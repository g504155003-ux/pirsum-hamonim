import React from 'react';
import { Link } from 'react-router-dom';
import { LayoutGrid } from 'lucide-react';
import { useCategoryTree, useHeaderHeight, superUrl, openCategoryPanel } from './useCategoryTree';

// Sticky strip under the home hero: a yellow "כל התחומים" button + scrollable category chips.
// It sticks right under the sticky site header.
export default function CategoryStrip() {
  const { supers } = useCategoryTree();
  const top = useHeaderHeight();
  if (!supers.length) return null;

  return (
    <div
      className="ds-root sticky z-40 border-b border-[var(--ds-border-soft)] bg-white/95 backdrop-blur"
      style={{ top }}
      dir="rtl"
    >
      <div className="mx-auto flex max-w-[1240px] items-center gap-3 px-4 py-2.5 lg:px-6">
        <button
          type="button"
          onClick={openCategoryPanel}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[var(--ds-yellow)] px-5 text-[15px] font-black text-[var(--ds-blue)] shadow-sm transition-transform hover:scale-[1.03]"
        >
          <LayoutGrid className="h-4 w-4" />
          כל התחומים
        </button>
        <nav aria-label="תחומים" className="-my-1 flex min-w-0 flex-1 gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {supers.map((sc) => (
            <Link
              key={sc.id}
              to={superUrl(sc.name)}
              className="inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-full bg-[var(--ds-surface-blue)] px-4 text-[15px] font-semibold text-[var(--ds-blue)] transition-colors hover:bg-[var(--ds-blue)] hover:text-white"
            >
              {sc.name}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
