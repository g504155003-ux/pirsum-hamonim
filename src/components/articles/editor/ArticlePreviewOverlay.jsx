import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import ArticleImage from '../ArticleImage';
import ArticleBody from '../ArticleBody';

export default function ArticlePreviewOverlay({
  open,
  onClose,
  title,
  summary,
  content,
  coverUri,
  typeLabel,
  category,
  businessName,
  readingMinutes,
  galleryUris = [],
  business,
}) {
  const [mobile,setMobile] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-slate-900/60 p-3 md:p-8 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="תצוגה מקדימה של התוכן"
      onClick={onClose}
    >
      <div
        className={"mx-auto bg-white rounded-2xl shadow-2xl overflow-hidden " + (mobile ? "max-w-[390px]" : "max-w-5xl")}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 md:px-6 py-3">
          <span className="font-bold text-slate-900 text-sm md:text-base">תצוגה מקדימה</span><div className="flex gap-2"><button type="button" className="border rounded-lg px-3 py-1 text-sm" onClick={()=>setMobile(false)}>מחשב</button><button type="button" className="border rounded-lg px-3 py-1 text-sm" onClick={()=>setMobile(true)}>נייד</button></div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900 rounded-lg px-2.5 py-1.5 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
          >
            <X className="w-4 h-4" />
            סגירה
          </button>
        </div>

        <article className="p-5 md:p-8">
          <p className="text-[11px] text-slate-400">
            מאמרים וטיפים{category ? ` / ${category}` : ''}
          </p>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 mt-1.5 leading-tight">
            {title || 'כותרת המאמר שלכם'}
          </h1>
          <p className="text-xs text-slate-500 mt-2">
            {typeLabel} · {businessName || 'העסק שלכם'} · כ־{readingMinutes} דקות קריאה
          </p>
          {summary && <p className="text-slate-600 text-base md:text-lg mt-3">{summary}</p>}
          {coverUri && (
            <ArticleImage uri={coverUri} alt="" className="w-full max-h-80 object-cover rounded-xl mt-4" />
          )}
          <div className="mt-5">
            {content.trim() ? (
              <ArticleBody content={content} />
            ) : (
              <p className="text-sm text-slate-400 italic">תוכן המאמר יופיע כאן.</p>
            )}
          </div>
          {galleryUris.length > 0 && <div className="grid grid-cols-2 gap-3 mt-5">{galleryUris.map(uri=><ArticleImage key={uri} uri={uri} className="w-full h-32 rounded-xl object-cover"/>)}</div>}
          <div className="mt-6 rounded-xl border p-4 bg-teal-50"><p className="text-xs text-teal-700">המומחה שמאחורי התוכן</p><b>{businessName || "העסק שלכם"}</b><p className="text-sm">{business?.description?.slice(0,160)}</p><div className="mt-3 text-teal-700 font-bold">לפרופיל העסק המלא ←</div></div>
        </article>
      </div>
    </div>
  );
}