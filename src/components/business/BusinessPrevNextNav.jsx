import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { getExpandedLocations } from '@/lib/businessLocationUtils';
import { sortBusinessesImagesFirst } from '@/lib/promotionUtils';
import { createBusinessUrl } from '@/components/business/businessSlug';

/**
 * רצועת ניווט בתחתית דף העסק — מעבר לעסק הקודם/הבא
 * מאותה קטגוריה ואותה עיר, בסדר זהה לעמוד הקטגוריה-עיר.
 */
export default function BusinessPrevNextNav({ business }) {
    const [neighbors, setNeighbors] = useState(null);

    useEffect(() => {
        let alive = true;
        if (!business?.id) return undefined;

        const cats = [...new Set([business.sub_category, business.main_category, ...(business.categories || [])].filter(Boolean))];
        const city = (business.addresses || [])[0]?.city || (business.locations || [])[0] || 'ארצי';
        if (cats.length === 0 || !city) { setNeighbors({}); return undefined; }

        base44.entities.Business.list('-created_date', 2000)
            .then((list) => {
                if (!alive) return;
                const group = sortBusinessesImagesFirst(
                    (list || []).filter((b) => {
                        // העסק הנוכחי תמיד נכלל בקבוצה (גם אם טרם אושר / חסרים שדות)
                        if (b.id === business.id) return true;
                        if (!b.is_active) return false;
                        const bCats = [...new Set([b.sub_category, b.main_category, ...(b.categories || [])].filter(Boolean))];
                        if (!bCats.some((c) => cats.includes(c))) return false;
                        if (city === 'ארצי') return true;
                        return getExpandedLocations(b).has(city);
                    })
                );
                const idx = group.findIndex((b) => b.id === business.id);
                if (idx === -1 || group.length < 2) { setNeighbors({}); return; }
                setNeighbors({
                    prev: idx > 0 ? group[idx - 1] : null,
                    next: idx < group.length - 1 ? group[idx + 1] : null,
                });
            })
            .catch(() => { if (alive) setNeighbors({}); });

        return () => { alive = false; };
    }, [business?.id]);

    if (!neighbors || (!neighbors.prev && !neighbors.next)) return null;

    return (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 mt-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {neighbors.prev ? (
                    <Link
                        to={createBusinessUrl(neighbors.prev.id, neighbors.prev.name)}
                        className="flex items-center gap-3 rounded-2xl border-2 border-slate-200 hover:border-teal-300 hover:bg-teal-50/50 p-4 transition-all group"
                    >
                        <ChevronRight className="w-6 h-6 text-teal-600 flex-shrink-0 group-hover:translate-x-0.5 transition-transform" />
                        <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-500">לעסק הקודם</div>
                            <div className="font-bold text-slate-900 truncate group-hover:text-teal-700 transition-colors">
                                {neighbors.prev.name}
                            </div>
                        </div>
                    </Link>
                ) : (
                    <div className="hidden sm:block" aria-hidden="true" />
                )}
                {neighbors.next && (
                    <Link
                        to={createBusinessUrl(neighbors.next.id, neighbors.next.name)}
                        className="flex items-center gap-3 justify-end text-left rounded-2xl border-2 border-slate-200 hover:border-teal-300 hover:bg-teal-50/50 p-4 transition-all group"
                    >
                        <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-500">לעסק הבא</div>
                            <div className="font-bold text-slate-900 truncate group-hover:text-teal-700 transition-colors">
                                {neighbors.next.name}
                            </div>
                        </div>
                        <ChevronLeft className="w-6 h-6 text-teal-600 flex-shrink-0 group-hover:-translate-x-0.5 transition-transform" />
                    </Link>
                )}
            </div>
        </div>
    );
}