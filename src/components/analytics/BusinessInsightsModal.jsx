import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { getBusinessAnalytics } from '@/functions/getBusinessAnalytics';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/page-dialog';
import { Eye, Phone, MessageCircle, Globe, MousePointerClick, Info, Clock, Mail, Star, AlertCircle } from 'lucide-react';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

const PERIODS = [
    { key: 'all', label: 'סה"כ כולל' },
    { key: 'last_24h', label: '24 שעות אחרונות' },
    { key: 'last_7d', label: '7 ימים אחרונים' },
    { key: 'last_30d', label: '30 ימים אחרונים' },
];

function StatCard({ icon: Icon, label, value, color }) {
    return (
        <div className={`bg-white rounded-2xl p-5 border border-slate-100 flex items-center gap-4 shadow-sm`}>
            <div className={`p-3 rounded-xl ${color}`}>
                <Icon className="w-5 h-5" />
            </div>
            <div>
                <div className="text-2xl font-black text-slate-900">{value ?? 0}</div>
                <div className="text-xs text-slate-500 font-medium mt-0.5">{label}</div>
            </div>
        </div>
    );
}

export default function BusinessInsightsModal({ businessId, businessName, viewCount, open, onClose }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);
    const [activePeriod, setActivePeriod] = useState('all');

    useEffect(() => {
        if (!open || !businessId) return;
        setLoading(true);
        setError(false);
        setData(null);
        getBusinessAnalytics({ businessId })
            .then(res => {
                const payload = res?.data ?? res;
                if (!payload || payload.error) {
                    console.error('getBusinessAnalytics failed:', payload?.error);
                    setError(true);
                    return;
                }
                setData(payload);
            })
            .catch(err => {
                console.error('getBusinessAnalytics failed:', err);
                setError(true);
            })
            .finally(() => setLoading(false));
    }, [open, businessId]);

    const periodData = data ? (activePeriod === 'all' ? data.all : data[activePeriod]) : null;

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-xl" dir="rtl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl font-black">
                        <MousePointerClick className="w-5 h-5 text-teal-600" />
                        נתוני חשיפה — {businessName}
                    </DialogTitle>
                </DialogHeader>

                {/* הערת תחילת מדידה */}
                <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
                    <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>נתוני הקליקים מתועדים החל מ 29/05/2026 — פעולות שבוצעו לפני הפעלת המערכת אינן כלולות.</span>
                </div>

                {loading ? (
                    <div className="flex justify-center py-10"><LoadingSpinner /></div>
                ) : error ? (
                    <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
                        <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                        <span>לא הצלחנו לטעון את נתוני החשיפה כרגע, ולכן לא מוצגים מספרים. נסו לסגור ולפתוח שוב את החלון.</span>
                    </div>
                ) : (
                    <>
                        {/* כפתורי תקופה */}
                        <div className="flex gap-2 flex-wrap">
                            {PERIODS.map(p => (
                                <button
                                    key={p.key}
                                    onClick={() => setActivePeriod(p.key)}
                                    className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-all ${
                                        activePeriod === p.key
                                            ? 'bg-teal-600 text-white border-teal-600'
                                            : 'bg-white text-slate-600 border-slate-200 hover:border-teal-400'
                                    }`}
                                >
                                    {p.label}
                                </button>
                            ))}
                        </div>

                        {/* כרטיסי נתונים */}
                        <div className="grid grid-cols-2 gap-3">
                            {activePeriod === 'all' && (
                                <StatCard
                                    icon={Eye}
                                    label="צפיות בדף העסק"
                                    value={viewCount}
                                    color="bg-purple-100 text-purple-600"
                                />
                            )}
                            <StatCard
                                icon={Eye}
                                label="חשיפות מספר טלפון"
                                value={periodData?.phone_revealed}
                                color="bg-blue-100 text-blue-600"
                            />
                            <StatCard
                                icon={Phone}
                                label="חיוגים ישירים"
                                value={periodData?.phone_call}
                                color="bg-teal-100 text-teal-600"
                            />
                            <StatCard
                                icon={MessageCircle}
                                label="לחיצות WhatsApp"
                                value={periodData?.whatsapp_click}
                                color="bg-green-100 text-green-600"
                            />
                            <StatCard
                                icon={Globe}
                                label="לחיצות לאתר"
                                value={periodData?.website_click}
                                color="bg-orange-100 text-orange-600"
                            />
                            {activePeriod === 'all' && (
                                <>
                                    <StatCard
                                        icon={Mail}
                                        label="הודעות שהתקבלו"
                                        value={data?.contact_messages_count}
                                        color="bg-indigo-100 text-indigo-600"
                                    />
                                    <StatCard
                                        icon={Star}
                                        label="המלצות שהתקבלו"
                                        value={data?.recommendations_count}
                                        color="bg-amber-100 text-amber-600"
                                    />
                                </>
                            )}
                        </div>

                        {!data && (
                            <p className="text-center text-slate-400 text-sm py-4">אין נתונים להצגה עדיין.</p>
                        )}
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}