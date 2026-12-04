import React from 'react';

export default function AreaSideMenu({ title, items, children }) {
  return (
    <div className="flex flex-col items-start gap-5 md:flex-row" dir="rtl">
      <aside className="sticky top-[var(--area-side-top,5rem)] z-30 flex w-full flex-none overflow-x-auto rounded-xl border border-slate-200 bg-white md:block md:max-h-[calc(100vh-var(--area-side-top,5rem)-1rem)] md:w-56 md:overflow-y-auto">
        <div className="hidden bg-slate-100 px-4 py-3 text-sm font-black text-slate-800 md:block">{title}</div>
        {items.map((it) => (
          <button
            key={it.label}
            type="button"
            onClick={it.onClick}
            className={`block min-h-[44px] flex-none whitespace-nowrap border-l border-slate-100 px-4 text-right text-sm font-bold md:w-full md:border-b md:border-l-0 ${it.active ? 'bg-teal-50 text-teal-800' : 'text-slate-700 hover:bg-teal-50'}`}>
            {it.label}
          </button>
        ))}
      </aside>
      <div className="w-full min-w-0 flex-1">{children}</div>
    </div>
  );
}
