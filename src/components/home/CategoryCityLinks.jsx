import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';

export default function CategoryCityLinks() {
    const [pages, setPages] = useState([]);
    const [businesses, setBusinesses] = useState([]);

    useEffect(() => {
        Promise.all([
            base44.entities.CategoryCityPage.list(undefined, 500),
            base44.entities.Business.filter({ is_active: true }, undefined, 1000),
        ]).then(([pagesData, bizData]) => {
            setPages(pagesData || []);
            setBusinesses(bizData || []);
        }).catch(console.error);
    }, []);

    // Build a map of slug -> page for generated pages
    const pagesBySlug = useMemo(() => {
        const map = {};
        pages.forEach(p => { map[p.slug] = p; });
        return map;
    }, [pages]);

    // Extract all unique category+city combos from active businesses
    const combos = useMemo(() => {
        const set = new Map(); // key: "cat||city"
        businesses.forEach(b => {
            const cats = b.categories?.length ? b.categories : (b.main_category ? [b.main_category] : []);
            const cities = [];
            (b.locations || []).forEach(l => cities.push(l));
            (b.addresses || []).forEach(a => { if (a.city) cities.push(a.city); });

            cats.forEach(cat => {
                // Add national
                const keyNational = `${cat}||ארצי`;
                if (!set.has(keyNational)) set.set(keyNational, { category: cat, city: 'ארצי', count: 0 });
                set.get(keyNational).count++;

                cities.forEach(city => {
                    const key = `${cat}||${city}`;
                    if (!set.has(key)) set.set(key, { category: cat, city, count: 0 });
                    set.get(key).count++;
                });
            });
        });
        return Array.from(set.values());
    }, [businesses]);

    // Group by category
    const grouped = useMemo(() => {
        const map = {};
        combos.forEach(({ category, city, count }) => {
            if (!map[category]) map[category] = [];
            map[category].push({ city, count });
        });
        return map;
    }, [combos]);

    if (combos.length === 0 && pages.length === 0) return null;

    const getSlug = (category, city) =>
        `${category}-${city}`.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');

    const getUrl = (category, city) => {
        const slug = getSlug(category, city);
        if (pagesBySlug[slug]) {
            return `${createPageUrl("CategoryCity")}?slug=${encodeURIComponent(slug)}`;
        }
        // Link even if page not generated yet - will show 404 gracefully
        return `${createPageUrl("CategoryCity")}?category=${encodeURIComponent(category)}&city=${encodeURIComponent(city)}`;
    };

    const sortedCategories = Object.keys(grouped).sort((a, b) => a.localeCompare(b, 'he'));

    return (
        <section className="bg-white border-t border-slate-100 py-12" dir="rtl">
            <div className="container mx-auto px-4">
                <h2 className="text-xl font-bold text-slate-900 mb-1">
                    מדריך עסקים חרדיים לפי תחום ועיר
                </h2>
                <p className="text-sm text-slate-500 mb-8">
                    ספריית עסקים מותאמת לציבור החרדי — לפי קטגוריה ומיקום
                </p>

                <div className="space-y-6">
                    {sortedCategories.map(category => {
                        const items = grouped[category].sort((a, b) => {
                            if (a.city === 'ארצי') return -1;
                            if (b.city === 'ארצי') return 1;
                            return a.city.localeCompare(b.city, 'he');
                        });
                        return (
                            <div key={category}>
                                <h3 className="text-sm font-bold text-slate-700 mb-2 border-r-2 border-teal-500 pr-2">
                                    {category}
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                    {items.map(({ city, count }) => {
                                        const slug = getSlug(category, city);
                                        const hasPage = !!pagesBySlug[slug];
                                        return (
                                            <Link
                                                key={city}
                                                to={getUrl(category, city)}
                                                className={`text-xs px-3 py-1.5 rounded-full transition-colors flex items-center gap-1 ${
                                                    hasPage
                                                        ? 'text-teal-700 bg-teal-50 hover:bg-teal-100 hover:text-teal-900'
                                                        : 'text-slate-500 bg-slate-50 hover:bg-slate-100 hover:text-slate-700'
                                                }`}
                                            >
                                                {city === 'ארצי' ? `${category} – ארצי` : `${category} ב${city}`}
                                                <span className="text-xs opacity-60">({count})</span>
                                            </Link>
                                        );
                                    })}
                                    {/* CTA to join */}
                                    <Link
                                        to={`${createPageUrl("JoinUs")}?category=${encodeURIComponent(category)}`}
                                        className="text-xs px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 hover:bg-amber-100 hover:text-amber-900 transition-colors border border-amber-200"
                                    >
                                        + פרסם עסק {category}
                                    </Link>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}