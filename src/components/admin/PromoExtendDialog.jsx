import React, { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CalendarClock, Plus, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

const PERIOD_OPTIONS = [
    { days: 7, label: '7 ימים' },
    { days: 14, label: '14 ימים' },
    { days: 30, label: '30 ימים' },
];

// מחשב נקודת התחלה לתוקף החדש: תוקף עתידי קיים ? התוקף הקיים : עכשיו
function getBaseDate(currentExpiry) {
    const now = new Date();
    if (currentExpiry) {
        const exp = new Date(currentExpiry);
        if (!isNaN(exp.getTime()) && exp > now) return exp;
    }
    return now;
}

// ערך ברירת מחדל לשדה תאריך מדויק (datetime-local) — מבוסס על התוקף הנוכחי או עכשיו+7 ימים
function defaultDateValue(currentExpiry) {
    const base = getBaseDate(currentExpiry);
    base.setDate(base.getDate() + 7);
    const pad = (n) => String(n).padStart(2, '0');
    return `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(base.getDate())}T${pad(base.getHours())}:${pad(base.getMinutes())}`;
}

export default function PromoExtendDialog({ business, open, onOpenChange, onSaved }) {
    const [mode, setMode] = useState('period');
    const [periodDays, setPeriodDays] = useState(7);
    const [dateValue, setDateValue] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (open && business) {
            setMode('period');
            setPeriodDays(7);
            setDateValue(defaultDateValue(business.temporary_image_expiry_date));
            setError('');
        }
    }, [open, business]);

    const currentExpiryLabel = useMemo(() => {
        if (!business?.temporary_image_expiry_date) return 'ללא תוקף פעיל';
        const exp = new Date(business.temporary_image_expiry_date);
        if (isNaN(exp.getTime())) return 'תאריך לא תקין';
        return format(exp, 'd בMMMM yyyy, HH:mm', { locale: he });
    }, [business]);

    const newExpiryPreview = useMemo(() => {
        if (mode === 'period') {
            const base = getBaseDate(business?.temporary_image_expiry_date);
            base.setDate(base.getDate() + periodDays);
            return base;
        }
        if (!dateValue) return null;
        const d = new Date(dateValue);
        return isNaN(d.getTime()) ? null : d;
    }, [mode, periodDays, dateValue, business]);

    const handleSave = async () => {
        if (!business) return;
        if (!newExpiryPreview) {
            setError('נא לבחור תאריך תפוגה תקין');
            return;
        }
        setSaving(true);
        setError('');
        try {
            await base44.entities.Business.update(business.id, {
                temporary_image_expiry_date: newExpiryPreview.toISOString(),
                // איפוס חותמות ההתראות כדי שהמערכת תוכל להודיע שוב על התוקף החדש
                temporary_image_pre_expiry_notified_at: null,
                temporary_image_last_notification_sent: null,
            });
            onSaved?.(business.id, newExpiryPreview.toISOString());
            onOpenChange?.(false);
        } catch (e) {
            setError(e?.message || 'שגיאה בשמירה');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-slate-900">
                        <CalendarClock className="w-5 h-5 text-teal-600" />
                        הארכת תוקף מבצע
                    </DialogTitle>
                    <DialogDescription>
                        {business?.name ? `${business.name} — ` : ''}התוקף הנוכחי: {currentExpiryLabel}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={() => setMode('period')}
                            className={`px-3 py-2.5 rounded-xl border text-sm font-bold transition-all ${
                                mode === 'period'
                                    ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                                    : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
                            }`}
                        >
                            <Plus className="w-4 h-4 inline ml-1" />
                            הוספת תקופה
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('date')}
                            className={`px-3 py-2.5 rounded-xl border text-sm font-bold transition-all ${
                                mode === 'date'
                                    ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                                    : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
                            }`}
                        >
                            <CalendarClock className="w-4 h-4 inline ml-1" />
                            תאריך מדויק
                        </button>
                    </div>

                    {mode === 'period' ? (
                        <div className="space-y-2">
                            <Label className="text-slate-700">בחר תקופה להוספה</Label>
                            <div className="grid grid-cols-3 gap-2">
                                {PERIOD_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.days}
                                        type="button"
                                        onClick={() => setPeriodDays(opt.days)}
                                        className={`px-3 py-2.5 rounded-xl border text-sm font-bold transition-all ${
                                            periodDays === opt.days
                                                ? 'bg-teal-50 text-teal-700 border-teal-300'
                                                : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
                                        }`}
                                    >
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <Label htmlFor="promo-expiry-date" className="text-slate-700">תאריך ושעת תפוגה</Label>
                            <Input
                                id="promo-expiry-date"
                                type="datetime-local"
                                value={dateValue}
                                onChange={(e) => setDateValue(e.target.value)}
                            />
                        </div>
                    )}

                    <div className="bg-teal-50/60 border border-teal-100 rounded-xl p-3 text-sm">
                        <span className="text-slate-500">תוקף חדש: </span>
                        <span className="font-bold text-teal-700">
                            {newExpiryPreview
                                ? format(newExpiryPreview, 'd בMMMM yyyy, HH:mm', { locale: he })
                                : '—'}
                        </span>
                    </div>

                    {error && <p className="text-sm text-red-600 font-medium">{error}</p>}
                </div>

                <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={() => onOpenChange?.(false)} disabled={saving}>
                        ביטול
                    </Button>
                    <Button onClick={handleSave} disabled={saving || !newExpiryPreview} className="bg-teal-600 hover:bg-teal-700">
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarClock className="w-4 h-4" />}
                        שמור תוקף
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}