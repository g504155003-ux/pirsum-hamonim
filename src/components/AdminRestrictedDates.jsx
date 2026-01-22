import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar, Trash2, Plus, Loader2, AlertCircle } from 'lucide-react';
import { format, addDays, getDay } from 'date-fns';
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

export default function AdminRestrictedDates() {
    const [restrictedDates, setRestrictedDates] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [newDate, setNewDate] = useState('');
    const [newDescription, setNewDescription] = useState('');
    const [isAdding, setIsAdding] = useState(false);

    useEffect(() => {
        loadRestrictedDates();
    }, []);

    const loadRestrictedDates = async () => {
        try {
            setIsLoading(true);
            const dates = await base44.entities.RestrictedDate.list();
            const sortedDates = (dates || []).sort((a, b) => new Date(a.date) - new Date(b.date));
            setRestrictedDates(sortedDates);
        } catch (error) {
            console.error('Failed to load restricted dates:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const addRestrictedDate = async (e) => {
        e.preventDefault();
        if (!newDate || !newDescription) return;

        try {
            setIsAdding(true);
            await base44.entities.RestrictedDate.create({
                date: newDate,
                description: newDescription,
                is_recurring: false
            });
            setNewDate('');
            setNewDescription('');
            await loadRestrictedDates();
        } catch (error) {
            console.error('Failed to add restricted date:', error);
            alert('שגיאה בהוספת תאריך');
        } finally {
            setIsAdding(false);
        }
    };

    const deleteRestrictedDate = async (id) => {
        try {
            await base44.entities.RestrictedDate.delete(id);
            await loadRestrictedDates();
        } catch (error) {
            console.error('Failed to delete restricted date:', error);
            alert('שגיאה במחיקת תאריך');
        }
    };

    const addFridaysAndSaturdays = async () => {
        try {
            setIsAdding(true);
            const today = new Date();
            const dates = [];
            
            // הוסף שישיים ושבתות לשנה הקרובה
            for (let i = 0; i < 365; i++) {
                const date = addDays(today, i);
                const dayOfWeek = getDay(date);
                
                if (dayOfWeek === 5) { // שישי
                    dates.push({
                        date: format(date, 'yyyy-MM-dd'),
                        description: 'שישי',
                        is_recurring: false
                    });
                } else if (dayOfWeek === 6) { // שבת
                    dates.push({
                        date: format(date, 'yyyy-MM-dd'),
                        description: 'שבת',
                        is_recurring: false
                    });
                }
            }
            
            // בדוק אילו תאריכים כבר קיימים
            const existingDates = new Set(restrictedDates.map(rd => rd.date));
            const newDates = dates.filter(d => !existingDates.has(d.date));
            
            // הוסף את התאריכים החדשים בבקשה אחת
            if (newDates.length > 0) {
                await base44.entities.RestrictedDate.bulkCreate(newDates);
            }
            
            await loadRestrictedDates();
            alert(`נוספו ${newDates.length} תאריכים (שישיים ושבתות)`);
        } catch (error) {
            console.error('Failed to add Fridays and Saturdays:', error);
            alert('שגיאה בהוספת תאריכים');
        } finally {
            setIsAdding(false);
        }
    };

    const addCommonHolidays2025 = async () => {
        try {
            setIsAdding(true);
            const holidays = [
                { date: '2025-09-22', description: 'ערב ראש השנה' },
                { date: '2025-09-23', description: 'ראש השנה יום א' },
                { date: '2025-09-24', description: 'ראש השנה יום ב' },
                { date: '2025-09-30', description: 'ערב יום כיפור' },
                { date: '2025-10-01', description: 'יום כיפור' },
                { date: '2025-10-05', description: 'ערב סוכות' },
                { date: '2025-10-06', description: 'סוכות יום א' },
                { date: '2025-10-07', description: 'סוכות יום ב' },
                { date: '2025-10-12', description: 'הושענא רבה' },
                { date: '2025-10-13', description: 'שמיני עצרת/שמחת תורה' },
                { date: '2025-12-14', description: 'ערב חנוכה' },
                { date: '2026-02-02', description: 'ט"ו בשבט' },
                { date: '2026-03-02', description: 'ערב פורים' },
                { date: '2026-03-03', description: 'פורים' },
                { date: '2026-03-31', description: 'ערב פסח' },
                { date: '2026-04-01', description: 'פסח יום א' },
                { date: '2026-04-02', description: 'פסח יום ב' },
                { date: '2026-04-06', description: 'שביעי של פסח' },
                { date: '2026-04-07', description: 'אחרון של פסח' },
                { date: '2026-05-09', description: 'ל"ג בעומר' },
                { date: '2026-05-20', description: 'ערב שבועות' },
                { date: '2026-05-21', description: 'שבועות יום א' },
                { date: '2026-05-22', description: 'שבועות יום ב' }
            ];
            
            const existingDates = new Set(restrictedDates.map(rd => rd.date));
            const newHolidays = holidays.filter(h => !existingDates.has(h.date));
            
            if (newHolidays.length > 0) {
                await base44.entities.RestrictedDate.bulkCreate(
                    newHolidays.map(holiday => ({
                        ...holiday,
                        is_recurring: true
                    }))
                );
            }
            
            await loadRestrictedDates();
            alert(`נוספו ${newHolidays.length} חגים`);
        } catch (error) {
            console.error('Failed to add holidays:', error);
            alert('שגיאה בהוספת חגים');
        } finally {
            setIsAdding(false);
        }
    };

    if (isLoading) {
        return (
            <Card>
                <CardContent className="flex justify-center items-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4 text-right">
                <CardTitle className="flex items-center gap-3 justify-end text-slate-900">
                    לוח ימי איסור שליחה אוטומטית
                    <div className="bg-white p-2 rounded-lg border border-slate-100 shadow-sm">
                        <Calendar className="w-5 h-5 text-teal-600" />
                    </div>
                </CardTitle>
                <CardDescription className="text-right">
                    הגדר תאריכים בהם המערכת לא תשלח מיילי התראה אוטומטיים (שישי, שבת, חגים, ערבי חגים)
                </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
                {/* כפתורי הוספה מהירה */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <Button
                        onClick={addFridaysAndSaturdays}
                        disabled={isAdding}
                        className="bg-slate-900 hover:bg-slate-800 text-white shadow-md shadow-slate-900/10"
                    >
                        {isAdding ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <Plus className="w-4 h-4 ml-2" />}
                        הוסף שישיים ושבתות (שנה קדימה)
                    </Button>
                    
                    <Button
                        onClick={addCommonHolidays2025}
                        disabled={isAdding}
                        className="bg-teal-600 hover:bg-teal-700 text-white shadow-md shadow-teal-600/10"
                    >
                        {isAdding ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <Plus className="w-4 h-4 ml-2" />}
                        הוסף חגים עבריים (2025-2026)
                    </Button>
                </div>

                {/* הוספת תאריך ידנית */}
                <form onSubmit={addRestrictedDate} className="space-y-4 bg-gray-50 p-4 rounded-lg">
                    <h3 className="font-semibold text-gray-700 text-right">הוסף תאריך ידנית</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label className="text-right block mb-2">תאריך</Label>
                            <Input
                                type="date"
                                value={newDate}
                                onChange={(e) => setNewDate(e.target.value)}
                                required
                            />
                        </div>
                        <div>
                            <Label className="text-right block mb-2">תיאור</Label>
                            <Input
                                type="text"
                                placeholder="למשל: ערב פסח"
                                value={newDescription}
                                onChange={(e) => setNewDescription(e.target.value)}
                                required
                            />
                        </div>
                    </div>
                    <Button type="submit" disabled={isAdding} className="w-full">
                        {isAdding ? <Loader2 className="w-4 h-4 ml-2 animate-spin" /> : <Plus className="w-4 h-4 ml-2" />}
                        הוסף תאריך
                    </Button>
                </form>

                {/* הצגת התאריכים */}
                <div className="space-y-2">
                    <h3 className="font-semibold text-gray-700 text-right">
                        תאריכים אסורים ({restrictedDates.length})
                    </h3>
                    
                    {restrictedDates.length === 0 ? (
                        <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
                            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                            <p>טרם הוגדרו תאריכים אסורים</p>
                            <p className="text-sm mt-1">השתמש בכפתורים למעלה להוספה מהירה</p>
                        </div>
                    ) : (
                        <div className="max-h-96 overflow-y-auto space-y-2">
                            {restrictedDates.map((restrictedDate) => {
                                const date = new Date(restrictedDate.date + 'T00:00:00');
                                const isPast = date < new Date();
                                
                                return (
                                    <div
                                        key={restrictedDate.id}
                                        className={`flex items-center justify-between p-3 rounded-xl border ${
                                            isPast ? 'bg-slate-100 border-slate-200' : 'bg-white border-slate-200 shadow-sm'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className={`p-2 rounded-lg ${isPast ? 'bg-slate-200' : 'bg-teal-50'}`}>
                                                <Calendar className={`w-4 h-4 ${isPast ? 'text-slate-400' : 'text-teal-600'}`} />
                                            </div>
                                            <div className="text-right">
                                                <div className={`font-bold ${isPast ? 'text-slate-500' : 'text-slate-900'}`}>
                                                    {format(date, 'd בMMMM yyyy', { locale: he })}
                                                </div>
                                                <div className={`text-sm ${isPast ? 'text-gray-400' : 'text-gray-600'}`}>
                                                    {restrictedDate.description}
                                                    {isPast && ' (עבר)'}
                                                </div>
                                            </div>
                                        </div>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent dir="rtl">
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>מחיקת תאריך אסור</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        האם אתה בטוח שברצונך למחוק את התאריך "{restrictedDate.description}"?
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                    <AlertDialogAction
                                                        onClick={() => deleteRestrictedDate(restrictedDate.id)}
                                                        className="bg-red-600 hover:bg-red-700"
                                                    >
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

                {/* הערה על backend function */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800 text-right">
                    <p className="font-semibold mb-2">ℹ️ איך זה עובד?</p>
                    <p>המערכת בודקת אוטומטית כל יום אילו עסקים צריכים התראה.</p>
                    <p className="mt-1">אם התאריך הנוכחי מופיע בלוח זה - המערכת תדלג על שליחת מיילים באותו יום.</p>
                    <p className="mt-2 text-xs">💡 מומלץ להוסיף את כל השישיים, השבתות והחגים לשנה הקרובה מראש.</p>
                </div>
            </CardContent>
        </Card>
    );
}