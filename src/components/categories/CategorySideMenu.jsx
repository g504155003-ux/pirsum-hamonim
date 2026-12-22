import React from 'react';
import CategoryExplorer from './CategoryExplorer';
import { useHeaderHeight } from './useCategoryTree';

// Sticky side menu for listing pages (desktop only): the same panel as everywhere else.
export default function CategorySideMenu({ className }) {
  const top = useHeaderHeight();
  return (
    <aside
      className={`ds-root sticky hidden w-[300px] shrink-0 self-start lg:block ${className || ''}`}
      style={{ top: top + 16 }}
      aria-label="כל התחומים"
    >
      <div className="flex max-h-[calc(100vh-140px)] flex-col rounded-[22px] border border-[var(--ds-border-soft)] bg-white p-4 shadow-[0_4px_14px_rgba(17,69,122,0.06)]">
        <h2 className="mb-3 text-[20px] font-black text-[var(--ds-blue)]">כל התחומים</h2>
        <CategoryExplorer layout="compact" className="min-h-0 flex-1" />
      </div>
    </aside>
  );
}
