import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { getBusinessAnalytics } from '@/functions/getBusinessAnalytics';
import { getFavoriteCountsBatch } from '@/functions/getFavoriteCountsBatch';
import { Eye, Phone, MessageCircle, Globe, ArrowUp, ArrowDown, ArrowRight, MousePointerClick, BarChart2, Info, Mail, Star, Heart, RefreshCw, Image as ImageIcon, Send } from 'lucide-react';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

const COLUMNS = [
    { key: 'business_name', label: 'שם עסק', icon: null },
    { key: 'view_count', label: 'צפיות', icon: Eye, color: 'text-purple-600' },
    { key: 'phone_revealed', label: 'חשיפות טלפון', icon: Eye, color: 'text-blue-600' },
    { key: 'phone_call', label: 'חיוגים', icon: Phone, color: 'text-teal-600' },
    { key: 'whatsapp_click', label: 'WhatsApp', icon: MessageCircle, color: 'text-green-600' },
    { key: 'website_click', label: 'לחיצות אתר', icon: Globe, color: 'text-orange-600' },
    { key: 'total', label: 'סה"כ קליקים', icon: MousePointerClick, color: 'text-slate-600' },
    { key: 'contact_messages_count', label: 'הודעות', icon: Mail, color: 'text-indigo-600', allOnly: true },
    { key: 'recommendations_count', label: 'המלצות', icon: Star, color: 'text-amber-600', allOnly: true },
    { key: 'favorites_count', label: 'מועדפים', icon: Heart, color: 'text-rose-600', allOnly: true },
    { key: 'image_count', label: 'תמונות', icon: ImageIcon, color: 'text-pink-600', allOnly: true },
    { key: 'promotion_emails_sent', label: 'מיילים שנשלחו', icon: Send, color: 'text-cyan-600', allOnly: true },
    { key: 'owner_email', label: 'מייל בעלים', icon: Mail, color: 'text-slate-600', allOnly: true, custom: true },
    { key: 'phone_numbers', label: 'טלפונים', icon: Phone, color: 'text-slate-600', allOnly: true, custom: true },
];

const PERIODS = [
    { key: 'all', label: 'סה"כ כולל' },
    { key: 'last_24h', label: '24 שעות אחרונות' },
    { key: 'last_7d', label: '7 ימים אחרונים' },
    { key: 'last_30d', label: '30 ימים אחרונים' },
];

function SortIcon({ direction }) {
    if (!direction) return <ArrowUp className="w-3 h-3 text-slate-300" />;
    return direction === 'asc'
        ? <ArrowUp className="w-3 h-3 text-teal-600" />
        : <ArrowDown className="w-3 h-3 text-teal-600" />;
}

export default function AdminAnalytics() {
    const [user, setUser] = useState(null);
    const [isAdmin, setIsAdmin] = useState(false);
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [activePeriod, setActivePeriod] = useState('all');
    const [sortCol, setSortCol] = useState('view_count');
    const [sortDir, setSortDir] = useState('desc');
    const [lastUpdated, setLastUpdated] = useState(null);
    const [refreshing, setRefreshing] = useState(false);

    const loadData = useCallback(() => {
        setRefreshing(true);
        return base44.auth.me()
            .then(u => {
                setUser(u);
                setIsAdmin(u?.role === 'admin');
                if (u?.role === 'admin') {
                    return getBusinessAnalytics({}).then(async res => {
                        const d = res?.data || null;
                        // מיזוג ספירת מועדפים ממקור אמין (getFavoriteCountsBatch)
                        try {
                            const ids = (d?.per_business || []).map(b => b.business_id).filter(Boolean);
                            const favRes = await getFavoriteCountsBatch({ business_ids: ids });
                            const counts = favRes?.counts || {};
                            if (d?.per_business) {
                                for (const b of d.per_business) {
                                    b.favorites_count = counts[b.business_id] || 0;
                                }
                            }
                        } catch (_) {}
                        setData(d);
                        setLastUpdated(new Date());
                    });
                }
            })
            .catch(() => {})
            .finally(() => { setLoading(false); setRefreshing(false); });
    }, []);

    useEffect(() => { loadData(); }, [loadData]);

    // רענון אוטומטי: בחזרה לכרטיסייה וכל 60 שניות — כדי שהמספרים יישארו עדכניים
    useEffect(() => {
        const onFocus = () => loadData();
        const onVisible = () => { if (!document.hidden) loadData(); };
        window.addEventListener('focus', onFocus);
        document.addEventListener('visibilitychange', onVisible);
        const interval = setInterval(loadData, 60000);
        return () => {
            window.removeEventListener('focus', onFocus);
            document.removeEventListener('visibilitychange', onVisible);
            clearInterval(interval);
        };
    }, [loadData]);

    const handleSort = (col) => {
        if (sortCol === col) {
            setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        } else {
            setSortCol(col);
            setSortDir('desc');
        }
    };

    const getRowValue = (row, col) => {
        if (col === 'business_name') return row.business_name;
        if (col === 'view_count') return row.view_count || 0;
        if (col === 'contact_messages_count') return row.contact_messages_count || 0;
        if (col === 'recommendations_count') return row.recommendations_count || 0;
        if (col === 'favorites_count') return row.favorites_count || 0;
        if (col === 'image_count') return row.image_count || 0;
        if (col === 'promotion_emails_sent') return row.promotion_emails_sent || 0;
        if (col === 'owner_email') return row.owner_email || '';
        if (col === 'phone_numbers') return Array.isArray(row.phone_numbers) ? row.phone_numbers.length : 0;
        if (activePeriod === 'all') return row[col] || 0;
        return row[activePeriod]?.[col] || 0;
    };

    const sortedRows = data?.per_business
        ? [...data.per_business].sort((a, b) => {
            const av = getRowValue(a, sortCol);
            const bv = getRowValue(b, sortCol);
            if (typeof av === 'string') return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
            return sortDir === 'asc' ? av - bv : bv - av;
        })
        : [];

    if (loading) {
        return <div className="flex justify-center items-center h-screen"><LoadingSpinner size="lg" /></div>;
    }

    if (!user || !isAdmin) {
        return (
            <div className="flex flex-col items-center justify-center h-screen gap-4">
                <BarChart2 className="w-12 h-12 text-slate-300" />
                <p className="text-xl font-bold text-slate-600">אין הרשאת גישה לעמוד זה</p>
                <a href="/Admin" className="text-teal-600 hover:underline font-medium text-sm">חזרה לניהול</a>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8F9FA] pb-16" dir="rtl">
            {/* Header */}
            <div className="bg-white border-b border-slate-100 mb-8">
                <div className="container mx-auto px-4 py-10">
                    <div className="flex items-center gap-4 mb-2">
                        <a href="/Admin" className="text-slate-400 hover:text-slate-600 flex items-center gap-1 text-sm">
                            <ArrowRight className="w-4 h-4" />
                            חזרה לניהול
                        </a>
                    </div>
                    <h1 className="text-3xl md:text-4xl font-black text-slate-900 mb-2 flex items-center gap-3">
                        <BarChart2 className="w-8 h-8 text-teal-600" />
                        נתוני חשיפה וקליקים — כל העסקים
                    </h1>
                    <p className="text-slate-500 text-base">סקירה מרכזית של ביצועי כל העסקים באתר</p>
                </div>
            </div>

            <div className="px-4 w-full">
                {/* הערת תחילת מדידה */}
                <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800 mb-6">
                    <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>נתוני הקליקים מתועדים החל מ 29/05/2026 — פעולות שבוצעו לפני הפעלת מערכת המדידה אינן כלולות. עמודת "צפיות" מציגה את הסכום ההיסטורי הכולל.</span>
                </div>

                {/* Period Tabs */}
                <div className="flex items-center justify-between gap-2 flex-wrap mb-6">
                    <div className="flex gap-2 flex-wrap">
                        {PERIODS.map(p => (
                            <button
                                key={p.key}
                                onClick={() => setActivePeriod(p.key)}
                                className={`text-sm font-bold px-4 py-2 rounded-full border transition-all ${
                                    activePeriod === p.key
                                        ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                                        : 'bg-white text-slate-600 border-slate-200 hover:border-teal-400'
                                }`}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>
                    <div className="flex items-center gap-3">
                        {lastUpdated && (
                            <span className="text-xs text-slate-400 whitespace-nowrap">
                                עודכן: {lastUpdated.toLocaleTimeString('he-IL')}
                            </span>
                        )}
                        <button
                            onClick={() => loadData()}
                            className="flex items-center gap-1.5 text-sm font-bold px-3 py-2 rounded-full border border-slate-200 bg-white text-slate-600 hover:border-teal-400 hover:text-teal-600 transition-all"
                        >
                            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                            רענן
                        </button>
                    </div>
                </div>

                {/* Table */}
                {!data ? (
                    <div className="flex justify-center py-20"><LoadingSpinner /></div>
                ) : (
                    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="text-sm" style={{ minWidth: '1750px', width: '100%' }}>
                                <thead className="bg-slate-50 border-b border-slate-100">
                                    <tr>
                                        {COLUMNS.filter(col => !col.allOnly || activePeriod === 'all').map(col => (
                                            <th
                                                key={col.key}
                                                onClick={() => handleSort(col.key)}
                                                className="px-4 py-3 text-right font-bold text-slate-700 cursor-pointer hover:bg-slate-100 select-none whitespace-nowrap"
                                            >
                                                <div className="flex items-center gap-1.5 justify-end">
                                                    {col.icon && <col.icon className={`w-4 h-4 ${col.color}`} />}
                                                    {col.label}
                                                    <SortIcon direction={sortCol === col.key ? sortDir : null} />
                                                </div>
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {sortedRows.map(row => (
                                        <tr key={row.business_id} className="hover:bg-slate-50/60 transition-colors">
                                            <td className="px-4 py-3 font-semibold text-slate-900 max-w-[200px] truncate">{row.business_name}</td>
                                            <td className="px-4 py-3 text-center">
                                                <span className="font-bold text-purple-600">{row.view_count || 0}</span>
                                            </td>
                                            {['phone_revealed', 'phone_call', 'whatsapp_click', 'website_click', 'total'].map(col => {
                                                const val = activePeriod === 'all' ? (row[col] || 0) : (row[activePeriod]?.[col] || 0);
                                                return (
                                                    <td key={col} className="px-4 py-3 text-center">
                                                        <span className={`font-bold ${val > 0 ? 'text-slate-900' : 'text-slate-300'}`}>
                                                            {val}
                                                        </span>
                                                    </td>
                                                );
                                            })}
                                            {activePeriod === 'all' && (
                                                <>
                                                    <td className="px-4 py-3 text-center">
                                                        <span className={`font-bold ${(row.contact_messages_count || 0) > 0 ? 'text-indigo-600' : 'text-slate-300'}`}>
                                                            {row.contact_messages_count || 0}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <span className={`font-bold ${(row.recommendations_count || 0) > 0 ? 'text-amber-600' : 'text-slate-300'}`}>
                                                            {row.recommendations_count || 0}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <span className={`font-bold ${(row.favorites_count || 0) > 0 ? 'text-rose-600' : 'text-slate-300'}`}>
                                                            {row.favorites_count || 0}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <span className={`font-bold ${(row.image_count || 0) > 0 ? 'text-pink-600' : 'text-slate-300'}`}>
                                                            {row.image_count || 0}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <span className={`font-bold ${(row.promotion_emails_sent || 0) > 0 ? 'text-cyan-600' : 'text-slate-300'}`}>
                                                            {row.promotion_emails_sent || 0}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <span dir="ltr" className={`text-xs ${row.owner_email ? 'text-slate-600' : 'text-slate-300'}`}>
                                                            {row.owner_email || '—'}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        <div className="flex flex-col items-center gap-1">
                                                            {Array.isArray(row.phone_numbers) && row.phone_numbers.length > 0 ? (
                                                                row.phone_numbers.map((p, i) => (
                                                                    <span
                                                                        key={i}
                                                                        dir="ltr"
                                                                        className={`text-xs font-medium ${p.has_whatsapp ? 'text-green-600' : 'text-slate-600'}`}
                                                                    >
                                                                        {p.number}
                                                                    </span>
                                                                ))
                                                            ) : (
                                                                <span className="text-slate-300">—</span>
                                                            )}
                                                        </div>
                                                    </td>
                                                </>
                                            )}
                                        </tr>
                                    ))}
                                    {sortedRows.length === 0 && (
                                        <tr>
                                            <td colSpan={COLUMNS.length} className="py-16 text-center text-slate-400">
                                                אין נתונים להצגה
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 text-xs text-slate-400 text-left">
                            {sortedRows.length} עסקים
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}