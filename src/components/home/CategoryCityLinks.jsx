import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';

export default function CategoryCityLinks() {
    const [pages, setPages] = useState([]);

    useEffect(() => {
        base44.entities.CategoryCityPage.filter({ is_generated: true }, undefined, 200)
            .then(setPages)
            .catch(console.error);
    }, []);

    if (pages.length === 0) return null;

    // Group by category
    const grouped = pages.reduce((acc, page) => {
        if (!acc[page.category]) acc[page.category] = [];
        acc[page.category].push(page);
        return acc;
    }, {});

    return (
        <section className="bg-white border-t border-slate-100 py-12">
            <div className="container mx-auto px-4">
                <h2 className="text-xl font-bold text-slate-900 mb-2">
                    מדריך עסקים חרדיים לפי תחום ועיר
                </h2>
                <p className="text-sm text-slate-500 mb-8">
                    ספריית עסקים מותאמת לציבור החרדי — לפי קטגוריה ומיקום
                </p>
                <div className="space-y-6">
                    {Object.entries(grouped).sort((a, b) => a[0].localeCompare(b[0], 'he')).map(([category, items]) => (
                        <div key={category}>
                            <h3 className="text-sm font-bold text-slate-700 mb-2 border-r-2 border-teal-500 pr-2">
                                {category}
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {items.sort((a, b) => a.city.localeCompare(b.city, 'he')).map(page => (
                                    <Link
                                        key={page.id}
                                        to={`${createPageUrl("CategoryCity")}?slug=${encodeURIComponent(page.slug)}`}
                                        className="text-xs text-teal-700 hover:text-teal-900 hover:underline bg-teal-50 hover:bg-teal-100 px-3 py-1.5 rounded-full transition-colors"
                                    >
                                        {category} {page.city !== 'ארצי' ? `ב${page.city}` : '– ארצי'}
                                    </Link>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}