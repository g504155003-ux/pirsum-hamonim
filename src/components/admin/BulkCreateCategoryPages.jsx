import React, { useState, useRef } from 'react';
import { bulkCreateCategoryPages } from '@/functions/bulkCreateCategoryPages';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { base44 } from '@/api/base44Client';

export default function BulkCreateCategoryPages() {
    const [running, setRunning] = useState(false);
    const [done, setDone] = useState(false);
    const [stats, setStats] = useState(null);
    const [progress, setProgress] = useState(0);
    const [log, setLog] = useState([]);
    const [newPages, setNewPages] = useState([]);
    const stopRef = useRef(false);

    const BATCH_SIZE = 50;

    const stop = () => { stopRef.current = true; };

    const run = async () => {
        // אפס הכל לפני תחילת ריצה חדשה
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
        let totalCombos = 0;
        let createdThisRun = []; // מעקב אחר slugs שנוצרו בריצה הנוכחית

        while (true) {
            if (stopRef.current) {
                setLog(prev => [...prev, '⛔ התהליך נעצר על ידי המשתמש']);
                break;
            }

            const res = await bulkCreateCategoryPages({ batch_size: BATCH_SIZE, offset, created_this_run: createdThisRun });
            const data = res.data;

            // עדכן את רשימת ה-slugs שנוצרו בריצה הנוכחית
            if (data.created_this_run) {
                createdThisRun = data.created_this_run;
            }

            totalCreated += data.created || 0;
            totalSkipped += data.skipped || 0;
            totalCombos = data.total_combos || totalCombos;

            const pct = totalCombos > 0 ? Math.round(((offset + BATCH_SIZE) / totalCombos) * 100) : 0;
            setProgress(Math.min(pct, 100));
            setLog(prev => [...prev, `offset ${offset}: נוצרו ${data.created}, דולגו ${data.skipped}`]);

            // אסוף עמודים חדשים שנוצרו
            if (data.new_pages && data.new_pages.length > 0) {
                setNewPages(prev => [...prev, ...data.new_pages]);
            }

            if (data.done || !data.next_offset) break;
            offset = data.next_offset;

            await new Promise(r => setTimeout(r, 300));
        }

        setStats({ totalCreated, totalSkipped, totalCombos });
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

            {!running && !done && (
                <Button onClick={run} className="bg-teal-600 hover:bg-teal-700 text-white">
                    התחל יצירת עמודים
                </Button>
            )}

            {running && (
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-3 h-3 bg-teal-500 rounded-full animate-pulse" />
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
                                        ✅ /category-city/{page.slug || `${page.category}-${page.city}`}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {done && stats && (
                <div className="space-y-4">
                    <div className="bg-teal-50 border border-teal-100 rounded-xl p-4 space-y-2">
                        <p className="text-teal-700 font-bold">✅ הושלם!</p>
                        <p className="text-sm text-teal-600">נוצרו: <b>{stats.totalCreated}</b> עמודים חדשים</p>
                        <p className="text-sm text-teal-600">דולגו (קיימים): <b>{stats.totalSkipped}</b></p>
                        <p className="text-sm text-teal-600">סה"כ קומבינציות: <b>{stats.totalCombos}</b></p>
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
                                            href={`/category-city/${page.slug || `${page.category}-${page.city}`}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="hover:underline"
                                        >
                                            /category-city/{page.slug || `${page.category}-${page.city}`}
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