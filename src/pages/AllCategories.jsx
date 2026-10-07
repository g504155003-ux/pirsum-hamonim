import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useHomeData } from '@/hooks/useHomeData';
import { getIconByKey } from '@/lib/iconMap';
import { ChevronLeft } from 'lucide-react';

/**
 * עמוד "לכל הקטגוריות" — מציג את כל קטגוריות-העל ותתי-הקטגוריות שלהן כקישורים.
 */
export default function AllCategories() {
    const { superCategoriesForGrid = [], mainCategoryMap = {}, superCategoryIcons = {} } = useHomeData();

    useEffect(() => {
        document.title = 'כל הקטגוריות | פרסום המונים';
        let m = document.querySelector('meta[name="description"]');
        if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
        m.content = 'כל קטגוריות-העל ותתי-הקטגוריות של עסקים בקהילה החרדית — דפדוף וגילוי של עסקים לפי תחום.';
    }, []);

    return (
        <div className="min-h-screen bg-[#F8F9FA]">
            <div className="bg-white border-b border-slate-100">
                <div className="container mx-auto px-4 py-8 md:py-10">
                    <nav className="text-xs text-slate-400 mb-2">
                        <Link to="/" className="hover:text-teal-600">עמוד הבית</Link>
                        <span className="mx-1">/</span>
                        <span className="text-slate-600">כל הקטגוריות</span>
                    </nav>
                    <h1 className="text-2xl md:text-4xl font-black text-slate-900">כל הקטגוריות</h1>
                    <p className="text-slate-500 mt-1">כל העסקים מסודרים לפי קטגוריית-על ותת-קטגוריה</p>
                </div>
            </div>
            <div className="container mx-auto px-4 py-8 md:py-12">
                <div className="space-y-4">
                    {superCategoriesForGrid.map(cat => {
                        const Icon = getIconByKey(superCategoryIcons[cat.name]);
                        const subs = mainCategoryMap[cat.name] || [];
                        return (
                            <div key={cat.name} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                                <Link
                                    to={`/category/${cat.slug}`}
                                    className="flex items-center gap-3 p-4 md:p-5 hover:bg-teal-50 transition-colors group"
                                >
                                    <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center group-hover:bg-teal-500 group-hover:text-white transition-colors">
                                        <Icon className="w-5 h-5" />
                                    </div>
                                    <h2 className="text-lg md:text-xl font-black text-slate-900 flex-1">{cat.name}</h2>
                                    <ChevronLeft className="w-5 h-5 text-slate-300 group-hover:text-teal-600 transition-colors" />
                                </Link>
                                {subs.length > 0 && (
                                    <div className="px-4 md:px-5 pb-4 md:pb-5 flex flex-wrap gap-2 border-t border-slate-50 pt-3">
                                        {subs.map(sub => (
                                            <Link
                                                key={sub}
                                                to={`/category/${cat.slug}/${encodeURIComponent(sub.trim().replace(/\s+/g, '-'))}`}
                                                className="text-sm bg-slate-50 hover:bg-teal-100 hover:text-teal-700 text-slate-600 px-3 py-1.5 rounded-lg transition-colors font-medium"
                                            >
                                                {sub}
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}