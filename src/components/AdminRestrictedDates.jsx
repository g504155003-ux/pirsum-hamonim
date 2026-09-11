import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Calendar, Trash2, Plus, Loader2, AlertCircle, CheckCircle2, Ban, Repeat, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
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
} from "@/components/ui/alert-dialog";
import { WEEKDAYS, isRestrictedToday, getNextAllowedDate, getIsraelNow } from '@/lib/sendRestrictions';
import HebrewYearlyDatesCard from '@/components/admin/HebrewYearlyDatesCard';

export default function AdminRestrictedDates() {
    const [rules, setRules] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [newOnceDate, setNewOnceDate] = useState('');
    const [newOnceDesc, setNewOnceDesc] = useState('');
    const [newYearlyDate, setNewYearlyDate] = useState('');
    const [newYearlyDesc, setNewYearlyDesc] = useState('');

    const loadRules = useCallback(async () => {
        try {
            setIsLoading(true);
            const dates = await base44.entities.RestrictedDate.list('-date', 2000);
            setRules(dates || []);
        } catch (error) {
            console.error('Failed to load restricted dates:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadRules();
    }, [loadRules]);

    const weekdayRule = (day) => rules.find(r => (r.restriction_type || '') === 'weekday' && Number(r.weekday) === day);

    const toggleWeekday = async (day, label) => {
        try {
            setIsSaving(true);
            const existing = weekdayRule(day);
            if (existing) {
                await base44.entities.RestrictedDate.delete(existing.id);
            } else {
                await base44.entities.RestrictedDate.create({
                    restriction_type: 'weekday',
                    weekday: day,
                    description: label
                });
            }
            await loadRules();
        } catch (error) {
            console.error('Failed to toggle weekday:', error);
            alert('שגיאה בעדכון היום הקבוע');
        } finally {
            setIsSaving(false);
        }
    };

    const addOnceDate = async (e) => {
        e.preventDefault();
        if (!newOnceDate || !newOnceDesc) return;
        try {
            setIsSaving(true);
            await base44.entities.RestrictedDate.create({
                restriction_type: 'once',
                date: newOnceDate,
                description: newOnceDesc
            });
            setNewOnceDate('');
            setNewOnceDesc('');
            await loadRules();
        } catch (error) {
            console.error('Failed to add date:', error);
            alert('שגיאה בהוספת התאריך');
        } finally {
            setIsSaving(false);
        }
    };

    const addYearlyDate = async (e) => {
        e.preventDefault();
        if (!newYearlyDate || !newYearlyDesc) return;
        try {
            setIsSaving(true);
            await base44.entities.RestrictedDate.create({
                restriction_type: 'yearly',
                date: newYearlyDate,
                description: newYearlyDesc,
                is_recurring: true
            });
            setNewYearlyDate('');
            setNewYearlyDesc('');
            await loadRules();
        } catch (error) {
            console.error('Failed to add yearly date:', error);
            alert('שגיאה בהוספת החג החוזר');
        } finally {
            setIsSaving(false);
        }
    };

    const deleteRule = async (id) => {
        try {
            await base44.entities.RestrictedDate.delete(id);
            await loadRules();
        } catch (error) {
            console.error('Failed to delete:', error);
            alert('שגיאה במחיקה');
        }
    };

    if (isLoading) {
        return (
            <Card>
                <CardContent className="flex justify-center items-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-teal-500" />
                </CardContent>
            </Card>
        );
    }

    const onceRules = rules
        .filter(r => (r.restriction_type || (r.is_recurring ? 'yearly' : 'once')) === 'once')
        .sort((a, b) => new Date(a.date) - new Date(b.date));
    const yearlyRules = rules
        .filter(r => (r.restriction_type || (r.is_recurring ? 'yearly' : 'once')) === 'yearly')
        .sort((a, b) => String(a.date).slice(5).localeCompare(String(b.date).slice(5)));
    const hebrewRules = rules.filter(r => r.restriction_type === 'hebrew_yearly');

    const todayRestricted = isRestrictedToday(rules);
    const today = getIsraelNow();
    const nextAllowed = getNextAllowedDate(rules);

    const RuleRow = ({ rule, icon, iconClass }) => {
        const isPast = rule.restriction_type === 'once' && rule.date && new Date(rule.date + 'T00:00:00') < new Date(new Date().toDateString());
        return (
            <div className={`flex items-center justify-between p-3 rounded-xl border ${
                isPast ? 'bg-slate-100 border-slate-200' : 'bg-white border-slate-200 shadow-sm'
            }`}>
                <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${isPast ? 'bg-slate-200' : iconClass}`}>
                        {icon}
                    </div>
                    <div className="text-right">
                        <div className={`font-bold ${isPast ? 'text-slate-500' : 'text-slate-900'}`}>
                            {rule.date
                                ? format(new Date(rule.date + 'T00:00:00'),
                                    rule.restriction_type === 'yearly' ? "d בMMMM" : 'd בMMMM yyyy',
                                    { locale: he })
                                : rule.description}
                        </div>
                        <div className={`text-sm ${isPast ? 'text-gray-400' : 'text-gray-600'}`}>
                            {rule.description}
                            {rule.restriction_type === 'yearly' && ' · חוזר כל שנה'}
                            {isPast && ' (עבר)'}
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
                            <AlertDialogTitle>מחיקת יום איסור</AlertDialogTitle>
                            <AlertDialogDescription>
                                האם אתה בטוח שברצונך למחוק את "{rule.description}"?
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>ביטול</AlertDialogCancel>
                            <AlertDialogAction
                                onClick={() => deleteRule(rule.id)}
                                className="bg-red-600 hover:bg-red-700"
                            >
                                מחק
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        );
    };

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4 text-right">
                <CardTitle className="flex items-center gap-3 justify-end text-slate-900">
                    ימי איסור שליחה
                    <div className="bg-white p-2 rounded-lg border border-slate-100 shadow-sm">
                        <Calendar className="w-5 h-5 text-teal-600" />
                    </div>
                </CardTitle>
                <CardDescription className="text-right">
                    ימים שבהם המערכת לא תשלח מיילים אוטומטיים (סיכום חודשי, התראות, מיילי המשך, אישורי עסק). מייל שנתקל ביום איסור נשמר ונשלח אוטומטית ביום המותר הבא.
                </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-6">

                {/* מצב היום */}
                <div className={`rounded-xl p-4 border ${
                    todayRestricted ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'
                }`}>
                    <div className="flex items-center gap-3">
                        {todayRestricted
                            ? <Ban className="w-6 h-6 text-red-600 flex-shrink-0" />
                            : <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0" />}
                        <div className="text-right">
                            <div className={`font-bold ${todayRestricted ? 'text-red-800' : 'text-emerald-800'}`}>
                                {todayRestricted
                                    ? `היום, ${format(today, 'd בMMMM yyyy', { locale: he })}, אסור בשליחה אוטומטית`
                                    : `היום, ${format(today, 'd בMMMM yyyy', { locale: he })}, מותר בשליחה אוטומטית`}
                            </div>
                            <div className={`text-sm mt-0.5 ${todayRestricted ? 'text-red-700' : 'text-emerald-700'} flex items-center gap-1.5`}>
                                <Clock className="w-3.5 h-3.5" />
                                {todayRestricted
                                    ? `השליחה הבאה המותרת: ${format(nextAllowed, 'EEEE, d בMMMM', { locale: he })}`
                                    : 'מיילים אוטומטיים יישלחו כרגיל'}
                            </div>
                        </div>
                    </div>
                </div>

                {/* ימים קבועים בשבוע */}
                <div>
                    <h3 className="font-semibold text-gray-700 text-right mb-3">ימים קבועים בשבוע</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                        {WEEKDAYS.map(({ value, label }) => (
                            <div key={value} className={`flex items-center justify-between gap-2 p-3 rounded-xl border-2 transition-colors ${
                                weekdayRule(value) ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white'
                            }`}>
                                <Label className={`text-sm font-bold cursor-pointer ${weekdayRule(value) ? 'text-red-800' : 'text-slate-600'}`}>
                                    יום {label}
                                </Label>
                                <Switch
                                    checked={Boolean(weekdayRule(value))}
                                    disabled={isSaving}
                                    onCheckedChange={() => toggleWeekday(value, label)}
                                />
                            </div>
                        ))}
                    </div>
                </div>

                {/* הוספת תאריך חד-פעמי */}
                <form onSubmit={addOnceDate} className="space-y-3 bg-gray-50 p-4 rounded-xl">
                    <h3 className="font-semibold text-gray-700 text-right">הוסף תאריך חד-פעמי</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <Label className="text-right block mb-2">תאריך</Label>
                            <Input type="date" value={newOnceDate} onChange={(e) => setNewOnceDate(e.target.value)} required />
                        </div>
                        <div>
                            <Label className="text-right block mb-2">תיאור</Label>
                            <Input type="text" placeholder="למשל: ערב פסח, חתונה, אירוע מיוחד" value={newOnceDesc} onChange={(e) => setNewOnceDesc(e.target.value)} required />
                        </div>
                    </div>
                    <Button type="submit" disabled={isSaving} className="w-full bg-slate-900 hover:bg-slate-800 text-white">
                        {isSaving ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <Plus className="w-4 h-4 ml-2" />}
                        הוסף תאריך
                    </Button>
                </form>

                {/* הוספת חג חוזר */}
                <form onSubmit={addYearlyDate} className="space-y-3 bg-gray-50 p-4 rounded-xl">
                    <h3 className="font-semibold text-gray-700 text-right flex items-center gap-2">
                        <Repeat className="w-4 h-4 text-teal-600" />
                        הוסף חג חוזר (כל שנה)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <Label className="text-right block mb-2">תאריך</Label>
                            <Input type="date" value={newYearlyDate} onChange={(e) => setNewYearlyDate(e.target.value)} required />
                        </div>
                        <div>
                            <Label className="text-right block mb-2">תיאור</Label>
                            <Input type="text" placeholder="למשל: ערב פסח, פורים, ערב ראש השנה" value={newYearlyDesc} onChange={(e) => setNewYearlyDesc(e.target.value)} required />
                        </div>
                    </div>
                    <p className="text-xs text-gray-500 text-right">התאריך יחול בכל שנה לפי אותו יום בחודש — בלי צורך לעדכן שוב.</p>
                    <Button type="submit" disabled={isSaving} className="w-full bg-teal-600 hover:bg-teal-700 text-white">
                        {isSaving ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <Plus className="w-4 h-4 ml-2" />}
                        הוסף חג חוזר
                    </Button>
                </form>

                {/* תאריכים עבריים חוזרים */}
                <HebrewYearlyDatesCard rules={hebrewRules} isSaving={isSaving} onChanged={loadRules} />

                {/* רשימות */}
                <div className="space-y-5">
                    {yearlyRules.length > 0 && (
                        <div className="space-y-2">
                            <h3 className="font-semibold text-gray-700 text-right">חגים חוזרים ({yearlyRules.length})</h3>
                            <div className="max-h-72 overflow-y-auto space-y-2">
                                {yearlyRules.map(r => (
                                    <RuleRow key={r.id} rule={r} icon={<Repeat className="w-4 h-4 text-teal-600" />} iconClass="bg-teal-50" />
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="space-y-2">
                        <h3 className="font-semibold text-gray-700 text-right">תאריכים חד-פעמיים ({onceRules.length})</h3>
                        {onceRules.length === 0 ? (
                            <div className="text-center py-6 text-gray-500 bg-gray-50 rounded-lg">
                                <AlertCircle className="w-6 h-6 mx-auto mb-1 text-gray-400" />
                                <p className="text-sm">אין תאריכים חד-פעמיים — הוסף למעלה לפי הצורך</p>
                            </div>
                        ) : (
                            <div className="max-h-72 overflow-y-auto space-y-2">
                                {onceRules.map(r => (
                                    <RuleRow key={r.id} rule={r} icon={<Calendar className="w-4 h-4 text-teal-600" />} iconClass="bg-teal-50" />
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* הסבר */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800 text-right">
                    <p className="font-semibold mb-2">ℹ️ איך זה עובד?</p>
                    <p>כל המיילים האוטומטיים של המערכת בודקים את הלוח הזה לפני שליחה.</p>
                    <p className="mt-1">ביום איסור המייל לא נזנח — הוא נשמר ונשלח אוטומטית ביום המותר הבא.</p>
                    <p className="mt-1">חגים עבריים חוזרים מומרים אוטומטית בכל שנה לתאריך הלועזי המדויק לפי הלוח העברי — בלי צורך לעדכן שוב.</p>
                    <p className="mt-1 text-xs">💡 מיילי אימות כתובת מייל נשלחים תמיד, בכל יום.</p>
                </div>
            </CardContent>
        </Card>
    );
}