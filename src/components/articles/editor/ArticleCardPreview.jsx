import React from 'react';
import ArticleImage from '../ArticleImage';

export default function ArticleCardPreview({ coverUri, typeLabel, category, title, summary, businessName }) {
  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
      <div className="h-24 bg-gradient-to-br from-teal-50 to-slate-100">
        {coverUri ? (
          <ArticleImage uri={coverUri} alt="" className="w-full h-24 object-cover" />
        ) : (
          <div className="h-full flex items-center justify-center text-xs text-slate-400">תמונת המאמר</div>
        )}
      </div>
      <div className="p-3">
        <span className="inline-block text-[11px] font-bold text-teal-700 bg-teal-50 rounded px-2 py-0.5">
          {typeLabel}
          {category ? ` · ${category}` : ''}
        </span>
        <h4 className="font-bold text-slate-900 text-sm mt-2 line-clamp-2">{title || 'כותרת המאמר שלכם'}</h4>
        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{summary || 'כאן יופיע התקציר הקצר שתכתבו.'}</p>
        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
          <span className="text-slate-500 truncate">{businessName || 'העסק שלכם'}</span>
          <span className="text-teal-700 font-bold shrink-0">לדף העסק ←</span>
        </div>
      </div>
    </div>
  );
}