import React, { useState, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Trash2, Plus, Loader2, AlertCircle, Star } from 'lucide-react';
import { HEBREW_MONTHS, getHebrewMonthLabel, getHebrewYearlyDisplay, getMaxHebrewDay } from '@/lib/hebrewCalendar';
import { getIsraelNow } from '@/lib/sendRestrictions';

// כרטיס ניהול לחגים עבריים חוזרים — הגדרה לפי חודש ויום עבריים,
// המערכת ממירה אוטומטית בכל שנה לתאריך הלועזי המדויק (כולל ערב חג אופציונלי).
export default function HebrewYearlyDatesCard({ rules, isSaving, onChanged }) {
    const [month, setMonth] = useState('7');
    const [day, setDay] = useState('1');
    const [desc, setDesc] = useState('');
    const [includeEve, setIncludeEve] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const israelNow = getIsraelNow();
    const maxDay = getMaxHebrewDay(Number(month), israelNow);

    const addHoliday = async (e) => {
        e.preventDefault();
        if (!month || !day || !desc.trim()) return;
        if (Number(day) > getMaxHebrewDay(Number(month), israelNow)) {
            alert('היום שנבחר לא קיים בחודש העברי הזה');
            return;
        }
        try {
            setIsSubmitting(true);
            await base44.entities.RestrictedDate.create({
                restriction_type: 'hebrew_yearly',
                hebrew_month: Number(month),
                hebrew_day: Number(day),
                description: desc.trim(),
                include_eve: includeEve
            });
            setDesc('');
            setIncludeEve(false);
            await onChanged();
        } catch (error) {
            console.error('Failed to add Hebrew holiday:', error);
            alert('שגיאה בהוספת החג העברי');
        } finally {
            setIsSubmitting(false);
        }
    };

    const deleteRule = async (id) => {
        try {
            await base44.entities.RestrictedDate.delete(id);
            await onChanged();
        } catch (error) {
            console.error('Failed to delete Hebrew holiday:', error);
            alert('שגיאה במחיקה');
        }
    };

    const monthSortKey = (m) => (m >= 7 ? m - 7 : m + 6);
    const sortedRules = useMemo(() =>
        [...(rules || [])].sort((a, b) =>
            monthSortKey(Number(a.hebrew_month)) - monthSortKey(Number(b.hebrew_month)) ||
            Number(a.hebrew_day) - Number(b.hebrew_day)
        ), [rules]);

    const fmt = (p) => `${String(p.d).padStart(2, '0')}/${String(p.m).padStart(2, '0')}/${p.y}`;
    const fmtShort = (p) => `${String(p.d).padStart(2, '0')}/${String(p.m).padStart(2, '0')}`;

    return (
        <div className="space-y-3">
            <h3 className="font-semibold text-gray-700 text-right flex items-center gap-2">
                <Star className="w-4 h-4 text-indigo-600" />
                תאריכים עבריים חוזרים ({(rules || []).length})
            </h3>

            <form onSubmit={addHoliday} className="space-y-3 bg-gray-50 p-4 rounded-xl">
                <h4 className="font-medium text-gray-700 text-right">הוסף חג עברי חוזר</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                        <Label className="text-right block mb-2">חודש עברי</Label>
                        <Select value={month} onValueChange={(v) => {
                            setMonth(v);
                            const newMax = getMaxHebrewDay(Number(v), israelNow);
                            if (Number(day) > newMax) setDay(String(newMax));
                        }}>
                            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                            <SelectContent dir="rtl">
                                {HEBREW_MONTHS.map(({ value, label }) => (
                                    <SelectItem key={value} value={String(value)}>{label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div>
                        <Label className="text-right block mb-2">יום</Label>
                        <Select value={day} onValueChange={setDay}>
                            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                            <SelectContent dir="rtl">
                                {Array.from({ length: maxDay }, (_, i) => i + 1).map((d) => (
                                    <SelectItem key={d} value={String(d)}>{d}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div>
                        <Label className="text-right block mb-2">תיאור</Label>
                        <Input type="text" placeholder="למשל: יום כיפור, פסח, ערב ראש השנה" value={desc} onChange={(e) => setDesc(e.target.value)} required />
                    </div>
                </div>
                <div className="flex items-center justify-between p-3 rounded-xl border-2 border-slate-200 bg-white">
                    <Label className="text-sm font-bold text-slate-600 cursor-pointer">כלול גם את ערב החג</Label>
                    <Switch checked={includeEve} onCheckedChange={setIncludeEve} disabled={isSaving || isSubmitting} />
                </div>
                <p className="text-xs text-gray-500 text-right">
                    החג יחול בכל שנה לפי התאריך העברי — המערכת תמיר אותו אוטומטית לתאריך הלועזי המדויק של אותה שנה, בלי צורך לעדכן שוב.
                </p>
                <Button type="submit" disabled={isSaving || isSubmitting} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white">
                    {isSubmitting ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <Plus className="w-4 h-4 ml-2" />}
                    הוסף חג עברי
                </Button>
            </form>

            {(rules || []).length === 0 ? (
                <div className="text-center py-6 text-gray-500 bg-gray-50 rounded-lg">
                    <AlertCircle className="w-6 h-6 mx-auto mb-1 text-gray-400" />
                    <p className="text-sm">אין חגים עבריים חוזרים — הוסף למעלה לפי הצורך</p>
                </div>
            ) : (
                <div className="max-h-72 overflow-y-auto space-y-2">
                    {sortedRules.map((r) => {
                        const disp = getHebrewYearlyDisplay(r, israelNow);
                        return (
                            <div key={r.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white shadow-sm">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-lg bg-indigo-50">
                                        <Star className="w-4 h-4 text-indigo-600" />
                                    </div>
                                    <div className="text-right">
                                        <div className="font-bold text-slate-900">{r.description}</div>
                                        <div className="text-sm text-gray-600">
                                            {`יום ${r.hebrew_day} ב${getHebrewMonthLabel(r.hebrew_month)}`}
                                            {disp && ` · ${fmt(disp.holiday)}`}
                                            {disp && r.include_eve && ` · ערב: ${fmtShort(disp.eve)}`}
                                            {' · חוזר כל שנה בתאריך עברי'}
                                        </div>
                                    </div>
                                </div>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700 hover:bg-red-50">
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent dir="rtl">
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>מחיקת חג עברי</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                האם אתה בטוח שברצונך למחוק את "{r.description}"?
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>ביטול</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => deleteRule(r.id)} className="bg-red-600 hover:bg-red-700">
                                                מחק
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}