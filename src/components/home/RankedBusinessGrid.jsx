import React, { useState } from 'react';
import BusinessCard from '@/components/BusinessCard';
import { Loader2 } from 'lucide-react';

/**
 * רשת עסקים רגילה (ללא פסי קידום) לעמודי הרשימות.
 * תומכת בטעינה נוספה ("טען עוד").
 */
export default function RankedBusinessGrid({
    items = [],
    user,
    recommendationCounts = {},
    onCategoryClick,
    pageSize = 24,
    isLoading,
    rotatePromo = false,
}) {
    const [visible, setVisible] = useState(pageSize);
    const shown = items.slice(0, visible);

    if (isLoading) {
        return (
            <div className="flex justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
            </div>
        );
    }

    if (items.length === 0) {
        return (
            <div className="text-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm">
                <div className="text-5xl mb-3">📭</div>
                <h3 className="text-xl font-bold text-slate-900">אין עסקים להצגה</h3>
            </div>
        );
    }

    return (
        <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
                {shown.map(business => (
                    <BusinessCard
                        key={business.id}
                        business={business}
                        recommendationCount={recommendationCounts[business.id] || 0}
                        user={user}
                        onCategoryClick={onCategoryClick}
                        rotatePromo={rotatePromo}
                    />
                ))}
            </div>
            {items.length > visible && (
                <div className="flex justify-center mt-10">
                    <button
                        onClick={() => setVisible(v => v + pageSize)}
                        className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-8 py-3 rounded-xl shadow-md transition-all hover:-translate-y-0.5"
                    >
                        טען עוד עסקים
                    </button>
                </div>
            )}
        </div>
    );
}