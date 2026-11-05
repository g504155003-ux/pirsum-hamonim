import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import BusinessCard from '@/components/agent/BusinessCard';

// מטמון ברמת המודול כדי לא לשלוף שוב עסקים שכבר הוצגו בשיחה
const cache = new Map();

export default function BusinessResultsRow({ ids = [] }) {
    const key = ids.join(',');
    const [businesses, setBusinesses] = useState(() => ids.map((id) => cache.get(id)).filter(Boolean));

    useEffect(() => {
        let cancelled = false;
        const missing = ids.filter((id) => !cache.has(id));

        if (!missing.length) {
            setBusinesses(ids.map((id) => cache.get(id)).filter(Boolean));
            return undefined;
        }

        base44.entities.Business.filter({ id: { $in: missing } }, { limit: 12 })
            .then((page) => {
                (page?.items || []).forEach((biz) => cache.set(biz.id, biz));
                if (!cancelled) setBusinesses(ids.map((id) => cache.get(id)).filter(Boolean));
            })
            .catch(() => {
                if (!cancelled) setBusinesses(ids.map((id) => cache.get(id)).filter(Boolean));
            });

        return () => { cancelled = true; };
    }, [key]);

    if (!businesses.length) return null;

    // הכותרת מציגה את המספר המדויק של הכרטיסיות שמוצגות בפועל,
    // כדי שהסיכום והכרטיסיות תמיד יהיו תואמים.
    const countLabel = businesses.length === 1
        ? 'מצאתי עסק אחד מתאים:'
        : `מצאתי ${businesses.length} עסקים מתאימים:`;

    return (
        <div className="w-full">
            <p className="text-xs font-bold text-slate-500 mb-1.5">{countLabel}</p>
            <div className="flex gap-3 overflow-x-auto pb-2 w-full">
                {businesses.map((biz) => <BusinessCard key={biz.id} biz={biz} />)}
            </div>
        </div>
    );
}