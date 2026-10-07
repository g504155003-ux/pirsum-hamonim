import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { Flame, AlertCircle, ArrowDownUp, FileText, Image as ImageIcon, Video, ArrowRight, CalendarClock, Search, X, Pencil } from 'lucide-react';
import { createPageUrl } from "@/utils";
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import PromoExtendDialog from '@/components/admin/PromoExtendDialog';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { createBusinessUrl } from '@/components/business/businessSlug';
import BusinessForm from '@/components/BusinessForm';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

const FILTER_OPTIONS = [
    { id: 'all', label: 'הכל' },
    { id: 'active', label: 'פעילים' },
    { id: 'urgent', label: 'מסתיימים ב-24 שעות' },
    { id: 'expired', label: 'פג תוקף' },
    { id: 'no-expiry', label: 'ללא תוקף פעיל' },
];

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
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [extendTarget, setExtendTarget] = useState(null);
    const [previewTarget, setPreviewTarget] = useState(null);
    const [editTarget, setEditTarget] = useState(null);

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
                // כל העסקים שיש להם נכס מבצע שמור (תמונה/וידאו/PDF זמני) — גם אם פג תוקף
                setBusinesses((all || []).filter(b => b.temporary_image_url));
            } catch (error) {
                console.error('Failed to load promo businesses:', error);
            } finally {
                setIsLoading(false);
            }
        };
        check();
    }, []);

    const handleExtendSaved = useCallback((businessId, newExpiry) => {
        setBusinesses(prev => prev.map(b =>
            b.id === businessId ? { ...b, temporary_image_expiry_date: newExpiry } : b
        ));
    }, []);

    const reloadBusinesses = useCallback(async () => {
        try {
            const all = await base44.entities.Business.list();
            setBusinesses((all || []).filter(b => b.temporary_image_url));
        } catch (error) {
            console.error('Failed to reload promo businesses:', error);
        }
    }, []);

    const handleEditSaved = useCallback(() => {
        setEditTarget(null);
        reloadBusinesses();
    }, [reloadBusinesses]);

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
        noExpiry: rows.filter(r => r.status === 'no-expiry').length,
    }), [rows]);

    const filteredRows = useMemo(() => {
        return rows.filter(r => {
            if (statusFilter !== 'all' && r.status !== statusFilter) return false;
            if (searchQuery.trim()) {
                const q = searchQuery.trim().toLowerCase();
                const name = (r.name || '').toLowerCase();
                const email = (r.owner_email || '').toLowerCase();
                if (!name.includes(q) && !email.includes(q)) return false;
            }
            return true;
        });
    }, [rows, statusFilter, searchQuery]);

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
                    <p className="text-lg text-slate-500 font-medium">כל העסקים עם קובץ מבצע — פעילים ושפג תוקפם. ניתן לסנן, לחפש ולהאריך תוקף גם במקום בעל העסק.</p>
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
                        <div className="flex flex-col gap-3 p-5 border-b border-slate-100 bg-slate-50/50">
                            <div className="flex items-center justify-between flex-wrap gap-3">
                                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                    <div className="w-1 h-6 bg-red-500 rounded-full" />
                                    רשימת העסקים
                                    <span className="bg-slate-900 text-white text-xs px-2.5 py-1 rounded-full font-bold">{filteredRows.length}</span>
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
                            <div className="flex items-center gap-2 flex-wrap">
                                <div className="relative flex-1 min-w-[200px]">
                                    <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <Input
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="חיפוש לפי שם עסק או מייל..."
                                        className="pr-9 bg-white"
                                    />
                                </div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    {FILTER_OPTIONS.map(opt => (
                                        <button
                                            key={opt.id}
                                            onClick={() => setStatusFilter(opt.id)}
                                            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all border ${
                                                statusFilter === opt.id
                                                    ? 'bg-slate-900 text-white border-slate-900'
                                                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {filteredRows.length === 0 ? (
                            <div className="text-center py-16">
                                <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Flame className="w-8 h-8 text-slate-300" />
                                </div>
                                <p className="text-slate-500 font-medium">
                                    {rows.length === 0 ? 'אין עסקים עם קובץ מבצע כרגע' : 'אין תוצאות לסינון'}
                                </p>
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
                                            <th className="text-right font-semibold p-4">פעולות</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredRows.map(b => {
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
                                                        <button
                                                            onClick={() => setPreviewTarget(b)}
                                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${file.className} hover:opacity-80 transition-opacity cursor-pointer`}
                                                            title="צפה בקובץ"
                                                        >
                                                            <file.Icon className="w-3.5 h-3.5" />
                                                            {file.label}
                                                        </button>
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
                                                    <td className="p-4">
                                                        <div className="flex flex-col gap-2">
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => setEditTarget(b)}
                                                                className="border-blue-200 text-blue-700 hover:bg-blue-50 hover:border-blue-300"
                                                            >
                                                                <Pencil className="w-4 h-4 ml-1" />
                                                                ערוך פרטים
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => setExtendTarget(b)}
                                                                className="border-teal-200 text-teal-700 hover:bg-teal-50 hover:border-teal-300"
                                                            >
                                                                <CalendarClock className="w-4 h-4 ml-1" />
                                                                הארכת תוקף
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {extendTarget && (
                            <PromoExtendDialog
                                business={extendTarget}
                                open={!!extendTarget}
                                onOpenChange={(v) => !v && setExtendTarget(null)}
                                onSaved={handleExtendSaved}
                            />
                        )}

                        {editTarget && (
                            <Dialog open={!!editTarget} onOpenChange={(v) => !v && setEditTarget(null)}>
                                <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto p-4" dir="rtl">
                                    <BusinessForm
                                        business={editTarget}
                                        isAdmin={true}
                                        onSave={handleEditSaved}
                                        onCancel={() => setEditTarget(null)}
                                    />
                                </DialogContent>
                            </Dialog>
                        )}

                        {previewTarget && (
                            <Dialog open={!!previewTarget} onOpenChange={(v) => !v && setPreviewTarget(null)}>
                                <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden bg-transparent border-none shadow-none" dir="rtl">
                                    <div className="bg-white rounded-2xl overflow-hidden shadow-2xl">
                                        <div className="bg-slate-900 px-4 py-3 flex items-center justify-between">
                                            <span className="text-white font-bold text-sm">{previewTarget.name}</span>
                                            <button
                                                onClick={() => setPreviewTarget(null)}
                                                className="text-white/70 hover:text-white transition-colors"
                                            >
                                                <X className="w-5 h-5" />
                                            </button>
                                        </div>
                                        {(() => {
                                            const url = previewTarget.temporary_image_url;
                                            if (!url) return null;
                                            if (/\.(mp4|mov|avi|webm)$/i.test(url)) {
                                                return (
                                                    <video src={url} controls className="w-full max-h-[75vh] bg-black" />
                                                );
                                            }
                                            if (/\.(pdf)$/i.test(url)) {
                                                return (
                                                    <iframe src={url} className="w-full h-[75vh]" title={`תצוגת PDF - ${previewTarget.name}`} />
                                                );
                                            }
                                            return (
                                                <img src={url} alt={`תצוגה - ${previewTarget.name}`} className="w-full max-h-[75vh] object-contain bg-slate-50" />
                                            );
                                        })()}
                                    </div>
                                </DialogContent>
                            </Dialog>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}