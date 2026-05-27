import React, { useState, useRef } from 'react';
import { bulkCreateBusinessSeoPages } from '@/functions/bulkCreateBusinessSeoPages';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

export default function BulkCreateBusinessSeoPages() {
    const [running, setRunning] = useState(false);
    const [done, setDone] = useState(false);
    const [stats, setStats] = useState(null);
    const [progress, setProgress] = useState(0);
    const [log, setLog] = useState([]);
    const [newPages, setNewPages] = useState([]);
    const stopRef = useRef(false);

    const BATCH_SIZE = 10;

    const stop = () => { stopRef.current = true; };

    const run = async () => {
        setNewPages([]);
        setLog([]);
        setStats(null);
        setProgress(0);
        setDone(false);
        setRunning(true);
        stopRef.current = false;

        let offset = 0;
        let totalCreated = 0;
        let totalSkipped = 0;
        let totalBusinesses = 0;

        while (true) {
            if (stopRef.current) {
                setLog(prev => [...prev, '⛔ התהליך נעצר על ידי המשתמש']);
                break;
            }

            const res = await bulkCreateBusinessSeoPages({ batch_size: BATCH_SIZE, offset });
            const data = res.data;

            totalCreated += data.created || 0;
            totalSkipped += data.skipped || 0;
            totalBusinesses = data.total_combos || totalBusinesses;

            const pct = totalBusinesses > 0 ? Math.round(((offset + BATCH_SIZE) / totalBusinesses) * 100) : 0;
            setProgress(Math.min(pct, 100));
            setLog(prev => [...prev, `offset ${offset}: נוצרו ${data.created}, דולגו ${data.skipped}`]);

            if (data.new_pages && data.new_pages.length > 0) {
                setNewPages(prev => [...prev, ...data.new_pages]);
            }

            if (data.done || !data.next_offset) break;
            offset = data.next_offset;

            await new Promise(r => setTimeout(r, 300));
        }

        setStats({ totalCreated, totalSkipped, totalBusinesses });
        setRunning(false);
        setDone(true);
    };

    return (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
            <div>
                <h2 className="text-lg font-bold text-slate-900">יצירת עמודי עסק-קטגוריה-עיר (אינדקס עסקים)</h2>
                <p className="text-sm text-slate-500 mt-1">
                    יוצר עמוד לכל שילוב של עסק × קטגוריה × עיר (תואם לתפריט "אינדקס עסקים"). עמודים קיימים מדולגים.
                </p>
            </div>

            {!running && !done && (
                <Button onClick={run} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                    התחל יצירת עמודי אינדקס עסקים
                </Button>
            )}

            {running && (
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-3 h-3 bg-indigo-500 rounded-full animate-pulse" />
                            <span className="text-sm font-medium text-slate-700">יוצר עמודים... {progress}%</span>
                        </div>
                        <Button onClick={stop} variant="destructive" size="sm">
                            ⛔ עצור
                        </Button>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <div className="max-h-48 overflow-y-auto text-xs text-slate-500 space-y-1 font-mono bg-slate-50 p-3 rounded-xl">
                        {log.map((l, i) => <div key={i}>{l}</div>)}
                    </div>
                    {newPages.length > 0 && (
                        <div>
                            <p className="text-xs font-semibold text-slate-600 mb-1">עמודים חדשים שנוצרו ({newPages.length}):</p>
                            <div className="max-h-40 overflow-y-auto space-y-1 bg-green-50 p-3 rounded-xl border border-green-100">
                                {newPages.map((page, i) => (
                                    <div key={i} className="text-xs text-green-700 font-mono">
                                        ✅ /{page.slug}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {done && stats && (
                <div className="space-y-4">
                    <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 space-y-2">
                        <p className="text-indigo-700 font-bold">✅ הושלם!</p>
                        <p className="text-sm text-indigo-600">נוצרו: <b>{stats.totalCreated}</b> עמודים חדשים</p>
                        <p className="text-sm text-indigo-600">דולגו (קיימים): <b>{stats.totalSkipped}</b></p>
                        <p className="text-sm text-indigo-600">סה"כ עסקים פעילים: <b>{stats.totalBusinesses}</b></p>
                        <p className="text-xs text-slate-500 mt-2">עכשיו הגש את ה-Sitemap ל-Google Search Console כדי שגוגל יאנדקס את כל העמודים.</p>
                        <Button onClick={run} variant="outline" size="sm" className="mt-2">הרץ שוב</Button>
                    </div>
                    {newPages.length > 0 && (
                        <div>
                            <p className="text-sm font-semibold text-slate-700 mb-2">עמודים חדשים שנוצרו ({newPages.length}):</p>
                            <div className="max-h-64 overflow-y-auto space-y-1 bg-green-50 p-3 rounded-xl border border-green-100">
                                {newPages.map((page, i) => (
                                    <div key={i} className="text-xs text-green-700 font-mono flex items-center gap-2">
                                        <span className="text-green-500">✅</span>
                                        <a
                                            href={`/${page.slug}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="hover:underline"
                                        >
                                            /{page.slug}
                                        </a>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}