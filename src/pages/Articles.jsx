import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, PenLine, Clock, ArrowLeft, BookOpen, Sparkles, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import ArticleCard from '@/components/articles/ArticleCard';
import ArticleImage from '@/components/articles/ArticleImage';
import { ARTICLE_TYPES, getTypeMeta } from '@/components/articles/articleTypes';



export default function Articles() {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [category, setCategory] = useState('all');
  const [articles, setArticles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    base44.entities.BusinessArticle.filter({ status: 'published' }, { sort: '-published_at', limit: 100 })
      .then((page) => setArticles(page.items || []))
      .catch(() => setArticles([]))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    document.title = 'מאמרים וטיפים מבעלי מקצוע | פרסום המונים';
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'description';
      document.head.appendChild(meta);
    }
    meta.content = 'מרכז הידע של פרסום המונים: מאמרים, טיפים ומדריכים מבעלי העסקים והמומחים של הקהילה החרדית.';
  }, []);

  const articleCategories = useMemo(() => [...new Set(articles.map(a => a.category).filter(Boolean))].sort((a,b) => a.localeCompare(b,'he')), [articles]);

  const filtered = useMemo(() => {
    const q = query.trim();
    return articles.filter((a) => {
      if (type !== 'all' && a.content_type !== type) return false;
      if (category !== 'all' && a.category !== category) return false;
      if (!q) return true;
      return [a.title, a.summary, a.category, a.business_name].join(' ').includes(q);
    });
  }, [articles, query, type, category]);

  const isDefaultView = !query.trim() && type === 'all' && category === 'all';
  const featured = isDefaultView ? filtered.find((a) => a.is_featured) || filtered[0] || null : null;
  const list = featured ? filtered.filter((a) => a.id !== featured.id) : filtered;
  const featuredType = featured ? getTypeMeta(featured.content_type) : null;

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="container mx-auto px-4 pt-6">
        <nav className="text-xs text-slate-400">
          <Link to="/" className="hover:text-teal-600">עמוד הבית</Link>
          <span className="mx-1">/</span>
          <span className="text-slate-600">מאמרים וטיפים</span>
        </nav>
      </div>

      <section className="container mx-auto px-4 pt-4 pb-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-teal-600 via-teal-700 to-slate-900 text-white px-6 py-10 md:px-12 md:py-14">
          <div className="absolute -top-16 -left-10 w-64 h-64 rounded-full bg-teal-400/20 blur-3xl" />
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-2 text-xs font-bold bg-white/15 border border-white/20 rounded-full px-3 py-1">
              <Sparkles className="w-3.5 h-3.5" />
              מרכז הידע של פרסום המונים
            </span>
            <h1 className="text-3xl md:text-5xl font-black leading-tight mt-4">ידע מהמקצוענים.</h1>
            <p className="text-teal-50/90 mt-3 text-base md:text-lg">
              מאמרים, טיפים ומדריכים מבעלי העסקים והמומחים של הקהילה — כדי שתדעו לפני שאתם פונים.
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <Link
                to="/MyArticles"
                className="inline-flex items-center gap-2 bg-white text-teal-800 font-bold rounded-xl px-5 py-3 hover:bg-teal-50 transition-colors"
              >
                <PenLine className="w-4 h-4" />
                יש לכם ידע לשתף? פרסמו מאמר
              </Link>
              <a
                href="#articles-list"
                className="inline-flex items-center gap-2 border border-white/40 text-white font-bold rounded-xl px-5 py-3 hover:bg-white/10 transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                עיון בתכנים
              </a>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 md:p-5 mt-6">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-4 focus-within:border-teal-400 focus-within:ring-2 focus-within:ring-teal-100 transition">
            <Search className="w-5 h-5 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="מה תרצו לדעת? חפשו נושא, טיפ או בעל מקצוע..."
              className="flex-1 bg-transparent py-3 text-sm md:text-base outline-none text-slate-800 placeholder:text-slate-400"
            />
            {query && (
              <button onClick={() => setQuery('')} className="text-xs text-slate-400 hover:text-slate-600 font-bold">
                ניקוי
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2 mt-4">
            <button
              onClick={() => setType('all')}
              className={`text-xs md:text-sm font-bold px-4 py-1.5 rounded-full border transition-colors ${type === 'all' ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'}`}
            >
              כל סוגי התוכן
            </button>
            {ARTICLE_TYPES.map((t) => (
              <button
                key={t.value}
                onClick={() => setType(t.value)}
                className={`text-xs md:text-sm font-bold px-4 py-1.5 rounded-full border transition-colors ${type === t.value ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 mt-2">
            <button
              onClick={() => setCategory('all')}
              className={`text-[11px] md:text-xs px-3 py-1 rounded-full border transition-colors ${category === 'all' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'}`}
            >
              כל הקטגוריות
            </button>
            {articleCategories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`text-[11px] md:text-xs px-3 py-1 rounded-full border transition-colors ${category === c ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 pb-16" id="articles-list">
        {!isLoading && featured && (
          <section className="mb-10">
            <div className="flex items-end justify-between mb-4">
              <h2 className="text-xl md:text-2xl font-black text-slate-900 border-r-4 border-teal-500 pr-3">במוקד השבוע</h2>
              <span className="text-xs text-slate-400">בחירת המערכת</span>
            </div>
            <div className="grid md:grid-cols-2 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
              <Link to={`/articles/${featured.id}`} className="relative block min-h-[220px] md:min-h-[320px] overflow-hidden bg-slate-100">
                <ArticleImage uri={featured.cover_image_uri} alt={featured.title} className="absolute inset-0 w-full h-full object-cover" />
              </Link>
              <div className="p-6 md:p-8 flex flex-col justify-center">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${featuredType.className}`}>{featuredType.label}</span>
                  <span className="text-[11px] text-slate-400">{featured.category}</span>
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {featured.reading_minutes} דקות קריאה
                  </span>
                </div>
                <h3 className="text-2xl md:text-3xl font-black text-slate-900 leading-tight mt-3">{featured.title}</h3>
                <p className="text-slate-500 mt-3 leading-relaxed">{featured.summary}</p>
                <div className="flex items-center gap-2 mt-5">
                  <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 font-bold flex items-center justify-center text-sm">
                    {featured.business_name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">{featured.business_name}</p>
                    <p className="text-[11px] text-slate-400">{featured.category}</p>
                  </div>
                </div>
                <Link
                  to={`/articles/${featured.id}`}
                  className="inline-flex items-center gap-2 self-start mt-6 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl px-5 py-2.5 transition-colors"
                >
                  לקריאת המאמר
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </section>
        )}

        <div className="flex items-end justify-between mb-4">
          <h2 className="text-xl md:text-2xl font-black text-slate-900 border-r-4 border-teal-500 pr-3">
            {isDefaultView ? 'התכנים האחרונים' : 'תוצאות החיפוש'}
          </h2>
          <span className="text-xs text-slate-400">{filtered.length} תכנים</span>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
          </div>
        ) : list.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {list.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center">
            <p className="text-slate-500 font-medium">
              {articles.length === 0 ? 'מרכז הידע נפתח ממש בקרוב' : 'לא נמצאו תכנים מתאימים'}
            </p>
            <p className="text-sm text-slate-400 mt-1">
              {articles.length === 0 ? 'בינתיים אפשר להצטרף ולפרסם את התוכן הראשון.' : 'נסו מילת חיפוש אחרת או בחרו קטגוריה אחרת.'}
            </p>
          </div>
        )}

        <div className="mt-10 bg-teal-50 border border-teal-100 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-black text-slate-900">הידע שלכם שווה חשיפה.</h3>
            <p className="text-sm text-slate-600 mt-1">
              שתפו את הלקוחות בידע המקצועי שלכם, וכרטיס העסק שלכם יופיע אוטומטית לצד המאמר.
            </p>
          </div>
          <Link
            to="/MyArticles"
            className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl px-5 py-3 transition-colors shrink-0"
          >
            <PenLine className="w-4 h-4" />
            פרסום מאמר חדש
          </Link>
        </div>
      </div>
    </div>
  );
}