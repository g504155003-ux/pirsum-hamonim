import React from 'react';

export default function EditorSection({ step, title, hint, children }) {
  return (
    <section className="bg-white border border-slate-200 rounded-2xl shadow-sm">
      <div className="flex items-center gap-2 flex-wrap px-4 md:px-5 pt-4">
        {step && (
          <span className="text-[11px] font-bold text-teal-700 bg-teal-50 rounded px-2 py-0.5">{step}</span>
        )}
        <h3 className="font-bold text-slate-900 text-sm md:text-base">{title}</h3>
        {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
      </div>
      <div className="px-4 md:px-5 py-4">{children}</div>
    </section>
  );
}