import React, { useRef } from 'react';
import { Heading2, List } from 'lucide-react';

const TOOLS = [
  { key: 'h2', label: 'כותרת משנה', icon: Heading2, snippet: '\n\n## ' },
  { key: 'list', label: 'רשימת תבליטים', icon: List, snippet: '\n\n- ' },
];

export default function ArticleContentEditor({ value, onChange, id = 'article-content' }) {
  const ref = useRef(null);
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  const minutes = Math.max(1, Math.ceil(words / 200));

  const insert = (snippet) => {
    const el = ref.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    onChange(value.slice(0, start) + snippet + value.slice(end));
    requestAnimationFrame(() => {
      if (!el) return;
      const pos = start + snippet.length;
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5 border border-slate-200 border-b-0 rounded-t-xl bg-slate-50 px-2 py-1.5">
        <span className="text-[11px] text-slate-500 font-bold px-1">הוספה לתוכן:</span>
        {TOOLS.map(({ key, label, icon: Icon, snippet }) => (
          <button
            key={key}
            type="button"
            onClick={() => insert(snippet)}
            className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-teal-700 hover:bg-teal-50 rounded-md px-2 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>
      <label htmlFor={id} className="sr-only">תוכן המאמר</label>
      <textarea
        id={id}
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={'כאן מתחילים לכתוב. פסקה חדשה מופרדת בשורה ריקה.\n\n## כותרת משנה\n\n- נקודה ברשימה'}
        className="w-full min-h-[280px] leading-8 text-[16px] text-slate-800 border border-slate-200 rounded-b-xl p-4 outline-none focus:border-teal-300 focus:ring-2 focus:ring-teal-100 resize-y"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5 text-[11px] text-slate-400">
        <span>{words} מילים · כ־{minutes} דקות קריאה</span>
        <span>שורה ריקה בין פסקאות, ## לפני כותרת משנה, ו־ לפני פריט ברשימה.</span>
      </div>
    </div>
  );
}