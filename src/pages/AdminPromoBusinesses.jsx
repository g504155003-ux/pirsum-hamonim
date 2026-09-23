import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { Flame, AlertCircle, ArrowDownUp, FileText, Image as ImageIcon, Video, ArrowRight } from 'lucide-react';
import { createPageUrl } from "@/utils";
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

function getFileTypeInfo(url) {
    if (!url) return { label: '—', Icon: ImageIcon, className: 'bg-slate-100 text-slate-600' };
    if (/\.(pdf)$/i.test(url)) return { label: 'PDF', Icon: FileText, className: 'bg-red-50 text-red-600' };
    if (/\.(mp4|mov|avi|webm)$/i.test(url)) return { label: 'וידאו', Icon: Video, className: 'bg-purple-50 text-purple-600' };
    return { label: 'תמונה', Icon: ImageIcon, className: 'bg-teal-50 text-teal-600' };
}

export default function AdminPromoBusinesses() {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [businesses, setBusinesses] = useState([]);
    const [sortMode, setSortMode] = useState('days'); // 'days' | 'name'

    useEffect(() => {
        const check = async () => {
            try {
                const currentUser = await base44.auth.me();
                if (!currentUser || currentUser.role !== 'admin') {
                    setUser(currentUser || null);
                    setIsLoading(false);
                    return;
                }
                setUser(currentUser);
                const all = await base44.entities.Business.list();
                setBusinesses((all || []).filter(b => b.temporary_image_url));
            } catch (error) {
                console.error('Failed to load promo businesses:', error);
            } finally {
                setIsLoading(false);
            }
        };
        check();
    }, []);

    const rows = useMemo(() => {
        const now = new Date();
        const mapped = businesses.map(b => {
            const expiry = b.temporary_image_expiry_date ? new Date(b.temporary_image_expiry_date) : null;
            const msRemaining = expiry ? expiry - now : null;
            let status, daysText;
            if (!expiry) {
                status = 'no-expiry';
                daysText = null;
            } else if (msRemaining <= 0) {
                status = 'expired';
                daysText = `פג תוקף לפני ${Math.max(1, Math.ceil(Math.abs(msRemaining) / 86400000))} ימים`;
            } else {
                const days = Math.ceil(msRemaining / 86400000);
                daysText = days === 1 ? 'יום אחד' : `${days} ימים`;
                status = msRemaining <= 86400000 ? 'urgent' : 'active';
            }
            return { ...b, expiry, msRemaining, status, daysText };
        });
        if (sortMode === 'name') {
            mapped.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'he'));
        } else {
            mapped.sort((a, b) => {
                const av = a.msRemaining === null ? Infinity : a.msRemaining;
                const bv = b.msRemaining === null ? Infinity : b.msRemaining;
                return av - bv;
            });
        }
        return mapped;
    }, [businesses, sortMode]);

    const stats = useMemo(() => ({
        active: rows.filter(r => r.status === 'active' || r.status === 'urgent').length,
        urgent: rows.filter(r => r.status === 'urgent').length,
        expired: rows.filter(r => r.status === 'expired').length,
    }), [rows]);

    if (isLoading) {
        return <div className="flex justify-center items-center min-h-screen"><LoadingSpinner size="lg" /></div>;
    }

    if (!user) {
        return (
            <div className="container mx-auto py-20 text-center">
                <AlertCircle className="h-12 w-12 mx-auto text-purple-500" />
                <p className="mt-4 text-2xl font-bold text-gray-700">נדרשת התחברות</p>
                <button onClick={() => base44.auth.redirectToLogin(window.location.href)} className="mt-8 px-8 py-3 text-lg bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-bold">התחברות</button>
            </div>
        );
    }

    if (user.role !== 'admin') {
        return (
            <div className="container mx-auto py-20 text-center">
                <AlertCircle className="h-12 w-12 mx-auto text-red-500" />
                <p className="mt-4 text-2xl font-bold text-gray-700">אין לך הרשאת גישה לעמוד זה.</p>
                <p className="mt-2 text-gray-500">דף זה מיועד למנהלי המערכת בלבד.</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8F9FA]">
            <div className="bg-white border-b border-slate-100 mb-8">
                <div className="container mx-auto px-4 py-10 md:py-14">
                    <Link to={createPageUrl("Admin")} className="inline-flex items-center gap-2 text-teal-700 hover:text-teal-600 font-bold text-sm mb-6">
                        <ArrowRight className="w-4 h-4" />
                        חזרה לדף הניהול
                    </Link>
                    <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-2 flex items-center gap-3">
                        עסקים עם מבצע
                        <span className="bg-red-50 text-red-600 p-2 rounded-xl"><Flame className="w-7 h-7" /></span>
                    </h1>
                    <p className="text-lg text-slate-500 font-medium">מעקב אחר קבצי המבצע הפעילים והזמן שנותר לכל פרסום.</p>
                </div>
            </div>

            <div className="container mx-auto px-4 pb-20 max-w-5xl">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                    <Card className="border-0 shadow-sm bg-white">
                        <CardContent className="p-5 flex items-center gap-4">
                            <div className="bg-teal-50 text-teal-600 p-3 rounded-xl"><Flame className="w-6 h-6" /></div>
                            <div>
                                <p className="text-2xl font-black text-slate-900">{stats.active}</p>
                                <p className="text-sm text-slate-500 font-medium">מבצעים פעילים</p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="border-0 shadow-sm bg-white">
                        <CardContent className="p-5 flex items-center gap-4">
                            <div className="bg-orange-50 text-orange-600 p-3 rounded-xl"><AlertCircle className="w-6 h-6" /></div>
                            <div>
                                <p className="text-2xl font-black text-slate-900">{stats.urgent}</p>
                                <p className="text-sm text-slate-500 font-medium">מסתיימים ב-24 שעות</p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="border-0 shadow-sm bg-white">
                        <CardContent className="p-5 flex items-center gap-4">
                            <div className="bg-red-50 text-red-600 p-3 rounded-xl"><AlertCircle className="w-6 h-6" /></div>
                            <div>
                                <p className="text-2xl font-black text-slate-900">{stats.expired}</p>
                                <p className="text-sm text-slate-500 font-medium">פג תוקף (עדיין מצורף)</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                    <CardContent className="p-0">
                        <div className="flex items-center justify-between flex-wrap gap-3 p-5 border-b border-slate-100 bg-slate-50/50">
                            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                <div className="w-1 h-6 bg-red-500 rounded-full" />
                                רשימת העסקים
                                <span className="bg-slate-900 text-white text-xs px-2.5 py-1 rounded-full font-bold">{rows.length}</span>
                            </h2>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-slate-500 font-medium">מיון לפי:</span>
                                <Button
                                    size="sm"
                                    variant={sortMode === 'days' ? 'default' : 'outline'}
                                    onClick={() => setSortMode('days')}
                                    className={sortMode === 'days' ? 'bg-teal-600 hover:bg-teal-700' : ''}
                                >
                                    <ArrowDownUp className="w-4 h-4 ml-1" />
                                    ימים שנותרו
                                </Button>
                                <Button
                                    size="sm"
                                    variant={sortMode === 'name' ? 'default' : 'outline'}
                                    onClick={() => setSortMode('name')}
                                    className={sortMode === 'name' ? 'bg-teal-600 hover:bg-teal-700' : ''}
                                >
                                    שם העסק
                                </Button>
                            </div>
                        </div>

                        {rows.length === 0 ? (
                            <div className="text-center py-16">
                                <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Flame className="w-8 h-8 text-slate-300" />
                                </div>
                                <p className="text-slate-500 font-medium">אין עסקים עם קובץ מבצע כרגע</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="text-slate-500 text-xs border-b border-slate-100">
                                            <th className="text-right font-semibold p-4">עסק</th>
                                            <th className="text-right font-semibold p-4">סוג קובץ</th>
                                            <th className="text-right font-semibold p-4">תאריך פקיעה</th>
                                            <th className="text-right font-semibold p-4">זמן שנותר</th>
                                            <th className="text-right font-semibold p-4">סטטוס</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {rows.map(b => {
                                            const file = getFileTypeInfo(b.temporary_image_url);
                                            const statusMap = {
                                                active: { label: 'פעיל', className: 'bg-green-50 text-green-700 border-green-200' },
                                                urgent: { label: 'מסתיים בקרוב', className: 'bg-orange-50 text-orange-700 border-orange-200' },
                                                expired: { label: 'פג תוקף', className: 'bg-red-50 text-red-700 border-red-200' },
                                                'no-expiry': { label: 'ללא תוקף פעיל', className: 'bg-slate-50 text-slate-500 border-slate-200' },
                                            };
                                            const st = statusMap[b.status];
                                            const daysColor = b.status === 'expired' ? 'text-red-600 font-bold'
                                                : b.status === 'urgent' ? 'text-orange-600 font-bold'
                                                : b.status === 'no-expiry' ? 'text-slate-400'
                                                : 'text-green-700 font-semibold';
                                            return (
                                                <tr key={b.id} className="hover:bg-slate-50/50 transition-colors">
                                                    <td className="p-4">
                                                        <Link to={createBusinessUrl(b.id, b.name)} className="font-bold text-slate-900 hover:text-teal-600 transition-colors">
                                                            {b.name}
                                                        </Link>
                                                        <div className="text-xs text-slate-400 truncate max-w-[220px]">{b.owner_email}</div>
                                                    </td>
                                                    <td className="p-4">
                                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${file.className}`}>
                                                            <file.Icon className="w-3.5 h-3.5" />
                                                            {file.label}
                                                        </span>
                                                    </td>
                                                    <td className="p-4 text-slate-600 whitespace-nowrap">
                                                        {b.expiry ? format(b.expiry, 'd בMMMM yyyy, HH:mm', { locale: he }) : '—'}
                                                    </td>
                                                    <td className={`p-4 whitespace-nowrap ${daysColor}`}>
                                                        {b.daysText || '—'}
                                                    </td>
                                                    <td className="p-4">
                                                        <Badge variant="outline" className={`text-xs font-semibold ${st.className}`}>{st.label}</Badge>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}