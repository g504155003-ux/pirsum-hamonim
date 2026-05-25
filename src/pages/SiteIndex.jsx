/**
 * SiteIndex - מפת אתר HTML סטטית
 * נועד לעזור ל-Googlebot לגלות את כל דפי ה-SEO ההיררכיים (עסק × קטגוריה × עיר)
 * דרך crawling רגיל - בלי תפריטי dropdown או אינטראקציות.
 *
 * הדף מציג את כל הקישורים בצורה גלויה, רנדור מיידי, ללא JavaScript תלוי-משתמש.
 */
import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { BookOpen, MapPin, Building2 } from 'lucide-react';

export default function SiteIndex() {
    // SEO meta tags
    useEffect(() => {
        document.title = 'מפת אתר - אינדקס מלא של כל העסקים | פרסום המונים';

        const setMeta = (name, content) => {
            let tag = document.querySelector(`meta[name="${name}"]`);
            if (!tag) { tag = document.createElement('meta'); tag.setAttribute('name', name); document.head.appendChild(tag); }
            tag.content = content;
        };
        setMeta('description', 'מפת אתר מלאה - רשימת כל העסקים, הקטגוריות והאזורים בפרסום המונים. גלו עסקים חרדיים מומלצים בכל עיר ובכל תחום.');
        setMeta('robots', 'index, follow');

        let canonical = document.querySelector('link[rel="canonical"]');
        if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
        canonical.href = 'https://pirsum-hamonim.com/SiteIndex';
    }, []);

    // Fetch all SEO pages + active businesses + category-city pages
    const { data: seoPages = [], isLoading: loadingSeo } = useQuery({
        queryKey: ['site-index-seo-pages'],
        queryFn: () => base44.entities.BusinessSeoPage.filter({ is_active: true }, 'business_name', 9999),
        staleTime: 1000 * 60 * 30,
    });

    const { data: categoryCityPages = [], isLoading: loadingCC } = useQuery({
        queryKey: ['site-index-cc-pages'],
        queryFn: () => base44.entities.CategoryCityPage.list(undefined, 9999),
        staleTime: 1000 * 60 * 30,
    });

    const { data: businesses = [], isLoading: loadingBiz } = useQuery({
        queryKey: ['site-index-businesses'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }, 'name', 5000),
        staleTime: 1000 * 60 * 30,
    });

    const isLoading = loadingSeo || loadingCC || loadingBiz;

    // קבץ דפי SEO לפי עסק
    const seoByBusiness = useMemo(() => {
        const map = {};
        seoPages.forEach(p => {
            if (!p.business_slug || !p.category || !p.city) return;
            const key = p.business_name || p.business_slug;
            if (!map[key]) map[key] = { businessName: key, businessSlug: p.business_slug, pages: [] };
            map[key].pages.push(p);
        });
        return Object.values(map).sort((a, b) => (a.businessName || '').localeCompare(b.businessName || '', 'he'));
    }, [seoPages]);

    // קבץ דפי קטגוריה-עיר לפי קטגוריה
    const ccByCategory = useMemo(() => {
        const map = {};
        categoryCityPages.forEach(p => {
            if (!p.category || !p.city || !p.slug) return;
            if (!map[p.category]) map[p.category] = [];
            map[p.category].push(p);
        });
        Object.values(map).forEach(arr => arr.sort((a, b) => (a.city || '').localeCompare(b.city || '', 'he')));
        return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0], 'he'));
    }, [categoryCityPages]);

    // מיין עסקים לפי שם
    const sortedBusinesses = useMemo(() =>
        [...businesses].sort((a, b) => (a.name || '').localeCompare(b.name || '', 'he')),
        [businesses]
    );

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8F9FA] py-12" dir="rtl">
            <div className="container mx-auto px-4 max-w-6xl">

                {/* Header */}
                <header className="mb-12 text-center">
                    <div className="inline-flex items-center gap-3 bg-teal-50 text-teal-700 px-4 py-2 rounded-full mb-4 text-sm font-bold">
                        <BookOpen className="w-4 h-4" />
                        מפת אתר מלאה
                    </div>
                    <h1 className="text-3xl md:text-5xl font-black text-slate-900 mb-4">
                        אינדקס מלא של פרסום המונים
                    </h1>
                    <p className="text-lg text-slate-600 max-w-2xl mx-auto">
                        כל העסקים, הקטגוריות, הערים והאזורים - במקום אחד. לחצו על כל קישור כדי להגיע לדף המלא.
                    </p>
                </header>

                {/* סקציה 1: רשימת כל העסקים */}
                <section className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100 mb-8">
                    <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                        <Building2 className="w-6 h-6 text-teal-600" />
                        כל העסקים ({sortedBusinesses.length})
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                        {sortedBusinesses.map(b => {
                            const shortId = (b.id || '').slice(0, 6);
                            const cleanName = (b.name || '').trim().replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
                            const slug = `${cleanName}-${shortId}`;
                            return (
                                <Link
                                    key={b.id}
                                    to={`/b/${encodeURIComponent(slug)}`}
                                    className="text-sm text-slate-700 hover:text-teal-600 hover:underline truncate px-2 py-1"
                                >
                                    {b.name}
                                </Link>
                            );
                        })}
                    </div>
                </section>

                {/* סקציה 2: דפי SEO של עסקים (עסק × קטגוריה × עיר) */}
                {seoByBusiness.length > 0 && (
                    <section className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100 mb-8">
                        <h2 className="text-2xl font-bold text-slate-900 mb-2 flex items-center gap-2">
                            <MapPin className="w-6 h-6 text-teal-600" />
                            עסקים לפי קטגוריה ואזור ({seoPages.length} דפים)
                        </h2>
                        <p className="text-slate-500 mb-6 text-sm">דפים ייחודיים לכל שילוב של עסק, קטגוריה ועיר.</p>

                        <div className="space-y-6">
                            {seoByBusiness.map(({ businessName, pages }) => (
                                <div key={businessName} className="border-b border-slate-100 pb-4 last:border-0">
                                    <h3 className="font-bold text-slate-900 mb-2 text-base">{businessName}</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {pages.map(p => {
                                            const bizSlug = encodeURIComponent((p.business_slug || '').trim());
                                            const catSlug = encodeURIComponent((p.category || '').trim().replace(/\s+/g, '-'));
                                            const citySlug = encodeURIComponent((p.city || '').trim().replace(/\s+/g, '-'));
                                            const href = `/${bizSlug}/${catSlug}/${citySlug}`;
                                            return (
                                                <Link
                                                    key={p.id}
                                                    to={href}
                                                    className="bg-slate-50 hover:bg-teal-50 hover:text-teal-700 text-slate-700 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 hover:border-teal-200 transition-colors"
                                                >
                                                    {p.category} ב{p.city}
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* סקציה 3: דפי קטגוריה-עיר */}
                {ccByCategory.length > 0 && (
                    <section className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                        <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                            <MapPin className="w-6 h-6 text-teal-600" />
                            קטגוריות לפי אזור ({categoryCityPages.length} דפים)
                        </h2>

                        <div className="space-y-6">
                            {ccByCategory.map(([category, pages]) => (
                                <div key={category} className="border-b border-slate-100 pb-4 last:border-0">
                                    <h3 className="font-bold text-slate-900 mb-2 text-base">{category}</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {pages.map(p => (
                                            <Link
                                                key={p.id}
                                                to={`/c/${encodeURIComponent(p.slug)}`}
                                                className="bg-slate-50 hover:bg-teal-50 hover:text-teal-700 text-slate-700 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 hover:border-teal-200 transition-colors"
                                            >
                                                {p.city}
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

            </div>
        </div>
    );
}