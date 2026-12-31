import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Clock, ArrowRight, Phone, MessageCircle, Share2, Loader2, ExternalLink, Pencil, Eye } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import ArticleReadingContent from '@/components/articles/ArticleReadingContent';
import ArticleImage from '@/components/articles/ArticleImage';
import ArticleCard from '@/components/articles/ArticleCard';
import {recordArticleUsage} from '@/components/articles/articleApi';
import { getTypeMeta } from '@/components/articles/articleTypes';
import { createBusinessUrl } from '@/components/business/businessSlug';

export default function ArticlePage() {
  const { id } = useParams();
  const [article, setArticle] = useState(null);
  const [business, setBusiness] = useState(null);
  const [related, setRelated] = useState([]);
  const [user, setUser] = useState(null);
  const [state, setState] = useState('loading');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setState('loading');
    (async () => {
      try {
        const me = await base44.auth.me().catch(() => null);
        if (cancelled) return;
        setUser(me);
        const item = await base44.entities.BusinessArticle.get(id);
        if (cancelled) return;
        const isOwner = me && (item.owner_email === me.email || item.created_by_id === me.id);
        if (item.status !== 'published' && me?.role !== 'admin' && !isOwner) {
          setState('notfound');
          return;
        }
        setArticle(item);
        setState('ready');
        base44.entities.Business.get(item.business_id).then((b) => !cancelled && setBusiness(b)).catch(() => {});
        const page = await base44.entities.BusinessArticle.filter(
          { business_id: item.business_id, status: 'published' },
          { sort: '-published_at', limit: 4 },
        );
        if (!cancelled) setRelated((page.items || []).filter((a) => a.id !== item.id).slice(0, 3));
      } catch (_) {
        if (!cancelled) setState('notfound');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (state === 'notfound') {
      const tag = document.createElement('meta');
      tag.name = 'prerender-status-code';
      tag.content = '404';
      document.head.appendChild(tag);
      document.title = 'התוכן לא נמצא | פרסום המונים';
      return () => tag.remove();
    }
    if (!article) return;
    const description = (article.summary || '').slice(0,160);
    document.title = (article.title || '').slice(0,65)+' | פרסום המונים';
    const setMeta = (name, content, property = false) => {
      const attr = property ? 'property' : 'name';
      let tag = document.querySelector(`meta[${attr}="${name}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, name);
        document.head.appendChild(tag);
      }
      tag.content = content;
    };
    setMeta('description', description);
    setMeta('og:title', article.title, true);
    setMeta('og:description', description, true);
    setMeta('og:type', 'article', true);
    setMeta('og:url', window.location.href, true);
    if(/^https:\/\//.test(article.cover_image_uri||''))setMeta('og:image',article.cover_image_uri,true);
    if(article.status!=='published'){const tag=document.createElement('meta');tag.name='robots';tag.content='noindex,nofollow';document.head.appendChild(tag);return()=>tag.remove();}
  }, [article, state]);

  useEffect(()=>{if(article?.status==='published')recordArticleUsage(article.id,'view');},[article?.id,article?.status]);
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);recordArticleUsage(article.id,'share');
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {
      // דפדפן ללא הרשאת לוח
    }
  };

  if (state === 'loading') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  if (state === 'notfound') {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-black text-slate-900">התוכן לא נמצא</h1>
        <p className="text-slate-500 mt-2">ייתכן שהתוכן הוסר או שעדיין לא אושר לפרסום.</p>
        <Link to="/articles" className="inline-block mt-6 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl px-5 py-3">
          חזרה למרכז הידע
        </Link>
      </div>
    );
  }

  const type = getTypeMeta(article.content_type);
  const phone = business?.phone_numbers?.[0];
  const whatsapp = business?.phone_numbers?.find((p) => p.has_whatsapp);
  const businessPath = article.business_slug
    ? `/b/${encodeURIComponent(article.business_slug)}`
    : createBusinessUrl(article.business_id, article.business_name);
  const isOwner = user && (article.owner_email === user.email || article.created_by_id === user.id);

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="container mx-auto px-4 pt-6">
        <nav className="text-xs text-slate-400 flex items-center gap-1 flex-wrap">
          <Link to="/" className="hover:text-teal-600">עמוד הבית</Link>
          <span>/</span>
          <Link to="/articles" className="hover:text-teal-600">מאמרים וטיפים</Link>
          <span>/</span>
          <span className="text-slate-600 line-clamp-1">{article.title}</span>
        </nav>
      </div>

      <div className="container mx-auto px-4 py-6 grid lg:grid-cols-[minmax(0,2.2fr)_minmax(280px,1fr)] gap-6 items-start">
        <article className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 md:p-9">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${type.className}`}>{type.label}</span>
            <span className="text-[11px] text-slate-500 font-semibold">{article.category}</span>
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {article.reading_minutes || 3} דקות קריאה
            </span>
            {(article.view_count || 0) > 0 && (
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Eye className="w-3 h-3" />
                {article.view_count} צפיות
              </span>
            )}
            {article.status !== 'published' && (
              <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                תצוגה מקדימה — טרם פורסם
              </span>
            )}
          </div>

          <h1 className="text-2xl md:text-4xl font-black text-slate-900 leading-tight mt-4">{article.title}</h1>
          <p className="text-lg text-slate-500 mt-3 leading-relaxed">{article.summary}</p>

          <div className="flex items-center gap-2 mt-5 pb-5 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 font-bold flex items-center justify-center">
              {(article.business_name || 'ע').charAt(0)}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">{article.author_name || article.business_name}</p>
              <p className="text-[11px] text-slate-400">
                {article.published_at ? new Date(article.published_at).toLocaleDateString('he-IL') : 'טרם פורסם'}
              </p>
            </div>
          </div>

          <ArticleReadingContent article={article}/>

          <div className="flex flex-wrap gap-2 mt-8 pt-6 border-t border-slate-100">
            <button
              onClick={share}
              className="inline-flex items-center gap-2 border border-slate-200 hover:border-teal-300 text-slate-700 font-bold text-sm rounded-xl px-4 py-2.5 transition-colors"
            >
              <Share2 className="w-4 h-4" />
              {copied ? 'הקישור הועתק' : 'שיתוף המאמר'}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${article.title} ${window.location.href}`)}`} onClick={()=>recordArticleUsage(article.id,"share")}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 border border-slate-200 hover:border-teal-300 text-slate-700 font-bold text-sm rounded-xl px-4 py-2.5 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              שליחה בוואטסאפ
            </a>
            {isOwner && (
              <Link
                to="/MyArticles"
                className="inline-flex items-center gap-2 border border-slate-200 hover:border-teal-300 text-slate-700 font-bold text-sm rounded-xl px-4 py-2.5 transition-colors"
              >
                <Pencil className="w-4 h-4" />
                עריכת התוכן
              </Link>
            )}
          </div>
        </article>

        <aside className="lg:sticky lg:top-32 2xl:top-24 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
            <p className="text-[11px] font-bold text-teal-700">המומחה שמאחורי התוכן</p>
            <div className="flex items-center gap-3 mt-3">
              <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-700 font-black text-xl flex items-center justify-center">
                {(article.business_name || 'ע').charAt(0)}
              </div>
              <div className="min-w-0">
                <h2 className="font-black text-slate-900 leading-tight">{article.business_name}</h2>
                <p className="text-xs text-slate-400">{article.category}</p>
              </div>
            </div>
            {business?.description && (
              <p className="text-sm text-slate-500 mt-4 leading-relaxed line-clamp-4">{business.description}</p>
            )}
            <div className="space-y-2 mt-5">
              {article.show_phone !== false && phone && (
                <a
                  href={`tel:${phone.number}`} onClick={()=>recordArticleUsage(article.id,"phone")}
                  className="flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm rounded-xl px-4 py-2.5 transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  {phone.number}
                </a>
              )}
              {article.show_contact !== false && whatsapp && (
                <a
                  href={`https://wa.me/972${whatsapp.number.replace(/\D/g, '').replace(/^0/, '')}`} onClick={()=>recordArticleUsage(article.id,"contact")}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-2 border border-teal-200 text-teal-700 hover:bg-teal-50 font-bold text-sm rounded-xl px-4 py-2.5 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  וואטסאפ
                </a>
              )}
              <Link
                to={businessPath} onClick={()=>recordArticleUsage(article.id,"business")}
                className="flex items-center justify-center gap-2 border border-slate-200 text-slate-700 hover:border-teal-300 font-bold text-sm rounded-xl px-4 py-2.5 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                לפרופיל העסק המלא
              </Link>
            </div>
          </div>

          {related.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-black text-slate-900 mb-3">עוד מהעסק</h3>
              <div className="space-y-2">
                {related.map((item) => (
                  <Link
                    key={item.id}
                    to={`/articles/${item.id}`}
                    className="flex items-start gap-2 text-sm text-slate-600 hover:text-teal-700 transition-colors"
                  >
                    <ArrowRight className="w-4 h-4 mt-0.5 shrink-0 text-teal-500" />
                    <span className="line-clamp-2">{item.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <Link
            to="/articles"
            className="block text-center text-sm font-bold text-teal-700 hover:text-teal-800 py-2"
          >
            חזרה לכל המאמרים והטיפים
          </Link>
        </aside>
      </div>

      {related.length > 0 && (
        <div className="container mx-auto px-4 pb-16">
          <h2 className="text-xl md:text-2xl font-black text-slate-900 border-r-4 border-teal-500 pr-3 mb-5">תכנים נוספים</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {related.map((item) => (
              <ArticleCard key={item.id} article={item} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}