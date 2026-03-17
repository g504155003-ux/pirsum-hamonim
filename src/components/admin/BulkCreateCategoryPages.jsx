import React, { useState, useRef } from 'react';
import { bulkCreateCategoryPages } from '@/functions/bulkCreateCategoryPages';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

export default function BulkCreateCategoryPages() {
    const [running, setRunning] = useState(false);
    const [done, setDone] = useState(false);
    const [stats, setStats] = useState(null);
    const [progress, setProgress] = useState(0);
    const [log, setLog] = useState([]);
    const [stopped, setStopped] = useState(false);
    const stopRef = React.useRef(false);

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

            {!running && !done && (
                <Button onClick={run} className="bg-teal-600 hover:bg-teal-700 text-white">
                    התחל יצירת עמודים
                </Button>
            )}

            {running && (
                <div className="space-y-3">
                    <div className="flex items-center gap-3">
                        <div className="w-3 h-3 bg-teal-500 rounded-full animate-pulse" />
                        <span className="text-sm font-medium text-slate-700">יוצר עמודים... {progress}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                    <div className="max-h-48 overflow-y-auto text-xs text-slate-500 space-y-1 font-mono bg-slate-50 p-3 rounded-xl">
                        {log.map((l, i) => <div key={i}>{l}</div>)}
                    </div>
                </div>
            )}

            {done && stats && (
                <div className="bg-teal-50 border border-teal-100 rounded-xl p-4 space-y-2">
                    <p className="text-teal-700 font-bold">✅ הושלם!</p>
                    <p className="text-sm text-teal-600">נוצרו: <b>{stats.totalCreated}</b> עמודים חדשים</p>
                    <p className="text-sm text-teal-600">דולגו (קיימים): <b>{stats.totalSkipped}</b></p>
                    <p className="text-sm text-teal-600">סה"כ קומבינציות: <b>{stats.totalCombos}</b></p>
                    <p className="text-xs text-slate-500 mt-2">עכשיו הגש את ה-Sitemap ל-Google Search Console כדי שגוגל יאנדקס את כל העמודים.</p>
                </div>
            )}
        </div>
    );
}