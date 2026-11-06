import React from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import BusinessCard from '@/components/agent/BusinessCard';
import useBusinessResults from '@/components/service-finder/useBusinessResults';

export default function BusinessResultsRow({ ids = [], offerEmail = false }) {
    const { data: businesses = [], isPending, isError, refetch } = useBusinessResults(ids);
    if (!ids.length) return null;
    if (isPending) return (
        <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" /> טוען את כרטיסיות העסקים...
        </div>
    );
    if (isError) return (
        <div role="alert" className="text-sm text-destructive">
            לא הצלחנו לטעון את כרטיסיות העסקים.
            <Button variant="link" size="sm" onClick={() => refetch()}>נסה שוב</Button>
        </div>
    );
    if (!businesses.length) return (
        <p className="text-sm text-muted-foreground">העסקים שנמצאו אינם זמינים כעת להצגה. אפשר לנסות חיפוש אחר.</p>
    );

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
            {offerEmail && <p className="mt-2 text-sm text-foreground">האם לשלוח לך את פרטי העסקים למייל?</p>}
        </div>
    );
}