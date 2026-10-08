import React from 'react';
import { Link } from 'react-router-dom';
import { getIconByKey } from '@/lib/iconMap';
import { ArrowLeft, LayoutGrid } from 'lucide-react';
import SectionHeader from './SectionHeader';

/**
 * מקטע "הקטגוריות" — ריבועים של קטגוריות-העל. לחיצה מובילה לעמוד הקטגוריה.
 * כפתור "לכל הקטגוריות" מוביל לעמוד המציג את כל העסקים לפי קטגוריה ותת-קטגוריה.
 */
export default function CategoriesGrid({ superCategories = [] }) {
    return (
        <section aria-labelledby="categories-heading" className="container mx-auto px-4">
            <SectionHeader
                id="categories-heading"
                title="הקטגוריות"
                subtitle="עיינו בכל תחומי העסקים ובעלי המקצוע בקהילה"
                to="/all-categories"
                icon={LayoutGrid}
                iconClassName="text-teal-600"
                buttonText="לכל הקטגוריות"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
                {superCategories.map(cat => {
                    const Icon = getIconByKey(cat.icon);
                    return (
                        <Link
                            key={cat.name}
                            to={`/category/${cat.slug}`}
                            className="group relative overflow-hidden rounded-2xl bg-white border-2 border-teal-100 hover:border-teal-500 shadow-sm hover:shadow-xl transition-all p-5 flex flex-col items-center text-center hover:-translate-y-1"
                        >
                            <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-3 group-hover:bg-teal-500 group-hover:text-white transition-colors">
                                <Icon className="w-6 h-6" />
                            </div>
                            <span className="font-bold text-slate-900 text-sm md:text-base leading-tight">{cat.name}</span>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}