import React from 'react';

export default function AreaSideMenu({ title, items, children }) {
  return (
    <div className="flex flex-col items-start gap-5 md:flex-row" dir="rtl">
      <aside className="w-full flex-none overflow-hidden rounded-xl border border-slate-200 bg-white md:w-56">
        <div className="bg-slate-100 px-4 py-3 text-sm font-black text-slate-800">{title}</div>
        {items.map((it) => (
          <button
            key={it.label}
            type="button"
            onClick={it.onClick}
            className={`block min-h-[44px] w-full border-b border-slate-100 px-4 text-right text-sm font-bold ${it.active ? 'bg-teal-50 text-teal-800' : 'text-slate-700 hover:bg-teal-50'}`}>
            {it.label}
          </button>
        ))}
      </aside>
      <div className="w-full min-w-0 flex-1">{children}</div>
    </div>
  );
}
