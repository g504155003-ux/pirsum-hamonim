import React from 'react';
import AlephonPageHeader from './AlephonPageHeader';

export default function AlephonCategoryIndex({ categoryAllPagesMap }) {
    const sortedCategories = Object.entries(categoryAllPagesMap)
        .sort((a, b) => a[0].localeCompare(b[0], 'he'));

    return (
        <div className="alephon-sheet bg-white shadow-xl relative overflow-hidden">
            {/* Border */}
            <div className="absolute inset-3 border-2 border-slate-700 rounded pointer-events-none" style={{ zIndex: 1 }} />
            <div className="absolute inset-4 border border-teal-500 rounded pointer-events-none" style={{ zIndex: 1 }} />

            <AlephonPageHeader pageNumber={3} isEven={false} categoryLabel="אינדקס קטגוריות מלא" />

            <div className="flex-1 px-7 sm:px-12 pt-6 pb-10 relative z-10">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 text-center mb-2 border-b-2 border-teal-500 pb-3">
                    אינדקס קטגוריות ראשיות ומשניות
                </h2>
                <p className="text-center text-slate-500 text-sm mb-6">כל קטגוריה עם מספרי העמודים בהם מופיעים העסקים</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10">
                    {sortedCategories.map(([cat, pages]) => (
                        <div key={cat} className="flex items-baseline justify-between py-1 border-b border-slate-100">
                            <span className="text-slate-800 text-sm font-medium leading-snug flex-1">{cat}</span>
                            <span className="text-slate-400 mx-2">·</span>
                            <span className="text-teal-700 text-sm font-bold text-left max-w-[55%] sm:max-w-none sm:whitespace-nowrap">{pages.join(', ')}</span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="text-center pb-6 text-xs text-slate-300 relative z-10">פרסום המונים • {new Date().getFullYear()}</div>
        </div>
    );
}