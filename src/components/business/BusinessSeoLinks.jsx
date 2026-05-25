/**
 * BusinessSeoLinks
 * רכיב שמציג קישורים פנימיים מדף עסק לכל דפי ה-SEO ההיררכיים שלו
 * (קומבינציות עסק × קטגוריה × עיר).
 *
 * מטרה: לאפשר ל-Googlebot לגלות את כל דפי ה-SEO דרך crawling פנימי,
 * במקום להסתמך רק על ה-sitemap.
 */
import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { MapPin } from 'lucide-react';

export default function BusinessSeoLinks({ businessId, currentSlug }) {
    const { data: seoPages = [] } = useQuery({
        queryKey: ['business-seo-links', businessId],
        queryFn: () => base44.entities.BusinessSeoPage.filter(
            { business_id: businessId, is_active: true },
            'category',
            500
        ),
        enabled: !!businessId,
        staleTime: 1000 * 60 * 10,
    });

    // סנן את הדף הנוכחי
    const otherPages = seoPages.filter(p => p.slug !== currentSlug);

    if (otherPages.length === 0) return null;

    // קבץ לפי קטגוריה
    const byCategory = otherPages.reduce((acc, p) => {
        if (!p.business_slug || !p.category || !p.city) return acc;
        if (!acc[p.category]) acc[p.category] = [];
        acc[p.category].push(p);
        return acc;
    }, {});

    return (
        <section className="container mx-auto px-4 pb-12">
            <div className="max-w-4xl mx-auto bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                <h2 className="text-xl md:text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <MapPin className="w-5 h-5 md:w-6 md:h-6 text-teal-600" />
                    אזורי שירות נוספים
                </h2>
                <p className="text-slate-600 mb-6 text-sm md:text-base">
                    דפים נוספים עם תכנים ייחודיים לאזורי שירות וקטגוריות נוספות:
                </p>

                <div className="space-y-5">
                    {Object.entries(byCategory).map(([category, pages]) => (
                        <div key={category}>
                            <h3 className="font-bold text-slate-800 mb-2 text-base md:text-lg">{category}</h3>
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
                                            className="bg-slate-50 hover:bg-teal-50 hover:text-teal-700 text-slate-700 px-3 py-1.5 rounded-lg text-sm font-medium border border-slate-200 hover:border-teal-200 transition-colors"
                                        >
                                            {category} ב{p.city}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}