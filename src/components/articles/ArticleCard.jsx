import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, ArrowLeft, Eye } from 'lucide-react';
import { getTypeMeta } from './articleTypes';
import ArticleCover from './ArticleCover';
import {createBusinessUrl} from '@/components/business/businessSlug';

export default function ArticleCard({ article }) {
  const type = getTypeMeta(article.content_type);
  return (
    <article className="group bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg hover:border-teal-100 transition-all overflow-hidden flex flex-col">
      <Link to={`/articles/${article.id}`} className="relative block aspect-[16/9] overflow-hidden bg-slate-100">
        <ArticleCover
          uri={article.cover_image_uri}
          businessId={article.business_id}
          alt={article.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <span className={`absolute top-3 right-3 text-[11px] font-bold px-2.5 py-1 rounded-full border bg-white/95 ${type.className}`}>
          {type.label}
        </span>
      </Link>
      <div className="p-4 md:p-5 flex flex-col flex-grow">
        <div className="flex items-center gap-2 text-[11px] text-slate-400 mb-2">
          <span className="font-semibold text-teal-700">{article.category}</span>
          <span>·</span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {article.reading_minutes || 3} דקות קריאה
          </span>
          {(article.view_count || 0) > 0 && (
            <>
              <span>·</span>
              <span className="flex items-center gap-1">
                <Eye className="w-3 h-3" />
                {article.view_count} צפיות
              </span>
            </>
          )}
        </div>
        <Link to={`/articles/${article.id}`}>
          <h3 className="text-lg font-black text-slate-900 leading-snug group-hover:text-teal-700 transition-colors line-clamp-2">
            {article.title}
          </h3>
        </Link>
        <p className="text-sm text-slate-500 mt-2 leading-relaxed line-clamp-3 flex-grow">{article.summary}</p>
        <div className="flex items-center justify-between gap-3 pt-4 mt-4 border-t border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 font-bold flex items-center justify-center text-xs shrink-0">
              {(article.business_name || 'ע').charAt(0)}
            </div>
            <div className="min-w-0">
              <Link to={article.business_slug ? "/b/"+encodeURIComponent(article.business_slug) : createBusinessUrl(article.business_id,article.business_name)} className="block text-xs font-bold text-teal-700 truncate hover:underline">{article.business_name} ←</Link>
              <p className="text-[11px] text-slate-400 truncate">{article.category}</p>
            </div>
          </div>
          <Link to={`/articles/${article.id}`} className="text-xs font-bold text-teal-700 hover:text-teal-800 flex items-center gap-1 shrink-0">
            לקריאה
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}