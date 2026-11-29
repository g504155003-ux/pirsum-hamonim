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
export default function BusinessPrevNextNav({ business, className }) {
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

    // new design (DS tokens); shown at the bottom of every business page template
    return (
        <nav aria-label="ניווט בין עסקים" className={className}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {neighbors.prev ? (
                    <Link
                        to={createBusinessUrl(neighbors.prev.id, neighbors.prev.name)}
                        className="group flex min-w-0 items-center gap-3 rounded-[20px] border border-[rgba(17,69,122,0.15)] bg-white p-4 transition-shadow hover:shadow-[0_0_19px_rgba(17,69,122,0.15)]"
                    >
                        <ChevronRight className="h-6 w-6 shrink-0 text-[var(--ds-blue)] transition-transform group-hover:translate-x-0.5" />
                        <div className="min-w-0">
                            <div className="text-[13px] text-[var(--ds-ink-muted)]">לעסק הקודם</div>
                            <div className="truncate text-[17px] font-black text-[var(--ds-blue)]">{neighbors.prev.name}</div>
                        </div>
                    </Link>
                ) : (
                    <div className="hidden sm:block" aria-hidden="true" />
                )}
                {neighbors.next && (
                    <Link
                        to={createBusinessUrl(neighbors.next.id, neighbors.next.name)}
                        className="group flex min-w-0 items-center gap-3 rounded-[20px] border border-[rgba(17,69,122,0.15)] bg-white p-4 transition-shadow hover:shadow-[0_0_19px_rgba(17,69,122,0.15)] justify-end text-left"
                    >
                        <div className="min-w-0">
                            <div className="text-[13px] text-[var(--ds-ink-muted)]">לעסק הבא</div>
                            <div className="truncate text-[17px] font-black text-[var(--ds-blue)]">{neighbors.next.name}</div>
                        </div>
                        <ChevronLeft className="h-6 w-6 shrink-0 text-[var(--ds-blue)] transition-transform group-hover:-translate-x-0.5" />
                    </Link>
                )}
            </div>
        </nav>
    );
}
