import React, { useState, useRef } from 'react';
import { bulkCreateCategoryPages } from '@/functions/bulkCreateCategoryPages';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { base44 } from '@/api/base44Client';
import { ExternalLink, RefreshCw } from 'lucide-react';

export default function BulkCreateCategoryPages() {
    const [running, setRunning] = useState(false);
    const [done, setDone] = useState(false);
    const [stats, setStats] = useState(null);
    const [progress, setProgress] = useState(0);
    const [log, setLog] = useState([]);
    const [stopped, setStopped] = useState(false);
    const stopRef = React.useRef(false);
    const [createdPages, setCreatedPages] = useState([]);
    const [loadingPages, setLoadingPages] = useState(false);
    const [showPages, setShowPages] = useState(false);
    const [pagesTotal, setPagesTotal] = useState(null);

    const loadCreatedPages = async (limit = 50) => {
        setLoadingPages(true);
        try {
            const pages = await base44.entities.CategoryCityPage.list('-created_date', limit);
            setCreatedPages(pages);
            const all = await base44.entities.CategoryCityPage.list('-created_date', 1);
            // get total count by listing with large limit
            const countPages = await base44.entities.CategoryCityPage.list('-created_date', 9999);
            setPagesTotal(countPages.length);
        } catch(e) {
            console.error(e);
        }
        setLoadingPages(false);
        setShowPages(true);
    };

    const BATCH_SIZE = 50;

    const stop = () => {
        stopRef.current = true;
        setStopped(true);
    };

    const run = async (resumeOffset = 0) => {
        setRunning(true);
        setDone(false);
        setStopped(false);
        stopRef.current = false;
        if (resumeOffset === 0) {
            setLog([]);
            setStats(null);
            setProgress(0);
        }

        let offset = resumeOffset;
        let totalCreated = stats?.totalCreated || 0;
        let totalSkipped = stats?.totalSkipped || 0;
        let totalCombos = stats?.totalCombos || 0;

        while (true) {
            if (stopRef.current) {
                setStats({ totalCreated, totalSkipped, totalCombos, pausedAt: offset });
                setRunning(false);
                return;
            }

            const res = await bulkCreateCategoryPages({ batch_size: BATCH_SIZE, offset });
            const data = res.data;

            totalCreated += data.created || 0;
            totalSkipped += data.skipped || 0;
            totalCombos = data.total_combos || totalCombos;

            const pct = totalCombos > 0 ? Math.round(((offset + BATCH_SIZE) / totalCombos) * 100) : 0;
            setProgress(Math.min(pct, 100));
            setLog(prev => [...prev, `offset ${offset}: נוצרו ${data.created}, דולגו ${data.skipped}`]);
            setStats({ totalCreated, totalSkipped, totalCombos, pausedAt: null });

            if (data.done || !data.next_offset) break;
            offset = data.next_offset;

            await new Promise(r => setTimeout(r, 300));
        }

        setStats({ totalCreated, totalSkipped, totalCombos, pausedAt: null });
        setRunning(false);
        setDone(true);
    };

    return (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
            <div>
                <h2 className="text-lg font-bold text-slate-900">יצירת עמודי קטגוריה-עיר לגוגל</h2>
                <p className="text-sm text-slate-500 mt-1">
                    יוצר עמוד לכל קומבינציה של קטגוריה × עיר × שכונה. כ-24,000+ עמודים. עמודים קיימים מדולגים.
                </p>
            </div>

            <div className="flex gap-2 flex-wrap">
                {!running && !done && !stopped && (
                    <Button onClick={() => run(0)} className="bg-teal-600 hover:bg-teal-700 text-white">
                        התחל יצירת עמודים
                    </Button>
                )}
                {!running && stopped && stats?.pausedAt != null && (
                    <>
                        <Button onClick={() => run(stats.pausedAt)} className="bg-teal-600 hover:bg-teal-700 text-white">
                            ▶ המשך מ-offset {stats.pausedAt}
                        </Button>
                        <Button onClick={() => run(0)} variant="outline">
                            התחל מחדש
                        </Button>
                    </>
                )}
                {running && (
                    <Button onClick={stop} variant="destructive">
                        ⏹ עצור
                    </Button>
                )}
                {done && (
                    <Button onClick={() => { setDone(false); setStats(null); setLog([]); setProgress(0); }} variant="outline">
                        הרץ שוב
                    </Button>
                )}
            </div>

            {(running || stopped || done) && log.length > 0 && (
                <div className="space-y-3">
                    <div className="flex items-center gap-3">
                        {running ? <div className="w-3 h-3 bg-teal-500 rounded-full animate-pulse" /> : <span>⏸</span>}
                        <span className="text-sm font-medium text-slate-700">
                            {running ? `יוצר עמודים... ${progress}%` : `מושהה — offset ${stats?.pausedAt}`}
                        </span>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <div className="max-h-48 overflow-y-auto text-xs text-slate-500 space-y-1 font-mono bg-slate-50 p-3 rounded-xl">
                        {log.map((l, i) => <div key={i}>{l}</div>)}
                    </div>
                </div>
            )}

            {stats && (
                <div className={`border rounded-xl p-4 space-y-2 ${done ? 'bg-teal-50 border-teal-100' : 'bg-amber-50 border-amber-100'}`}>
                    {done && <p className="font-bold text-teal-700">✅ הושלם!</p>}
                    {stopped && <p className="font-bold text-amber-700">⏸ הופסק — ניתן להמשיך</p>}
                    <p className="text-sm">נוצרו עד כה: <b>{stats.totalCreated}</b> עמודים חדשים</p>
                    <p className="text-sm">דולגו (קיימים): <b>{stats.totalSkipped}</b></p>
                    {stats.totalCombos > 0 && <p className="text-sm">סה"כ קומבינציות: <b>{stats.totalCombos}</b></p>}
                    {done && <p className="text-xs text-slate-500 mt-2">עכשיו הגש את ה-Sitemap ל-Google Search Console.</p>}
                </div>
            )}

            {/* פאנל סיכום דפים */}
            <div className="border border-slate-100 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="font-semibold text-slate-800">דפים שנוצרו במסד הנתונים</h3>
                        {pagesTotal !== null && <p className="text-xs text-slate-500">סה"כ {pagesTotal} דפים</p>}
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => loadCreatedPages()}
                        disabled={loadingPages}
                        className="flex items-center gap-1"
                    >
                        <RefreshCw className={`w-4 h-4 ${loadingPages ? 'animate-spin' : ''}`} />
                        {showPages ? 'רענן' : 'הצג דפים'}
                    </Button>
                </div>

                {showPages && (
                    <div className="max-h-80 overflow-y-auto space-y-1">
                        {createdPages.length === 0 && (
                            <p className="text-sm text-slate-400 text-center py-4">אין דפים עדיין</p>
                        )}
                        {createdPages.map(page => (
                            <div key={page.id} className="flex items-center justify-between text-sm py-1.5 border-b border-slate-50 last:border-0">
                                <div className="flex-1 min-w-0">
                                    <span className="font-medium text-slate-700">{page.category}</span>
                                    <span className="text-slate-400 mx-1">—</span>
                                    <span className="text-slate-600">{page.city}</span>
                                    {page.neighborhood && <span className="text-slate-400 text-xs mr-1">({page.neighborhood})</span>}
                                </div>
                                <a
                                    href={`/CategoryCity?slug=${page.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1 text-teal-600 hover:text-teal-700 text-xs font-mono flex-shrink-0 mr-2"
                                >
                                    /{page.slug}
                                    <ExternalLink className="w-3 h-3" />
                                </a>
                            </div>
                        ))}
                        {createdPages.length === 50 && (
                            <button
                                onClick={() => loadCreatedPages(200)}
                                className="text-xs text-teal-600 hover:underline w-full text-center py-2"
                            >
                                טען עוד (מציג 50 אחרונים)
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}