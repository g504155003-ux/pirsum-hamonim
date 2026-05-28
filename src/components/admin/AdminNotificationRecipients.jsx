import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Loader2, Mail, Plus, Trash2, BellRing } from 'lucide-react';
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

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export default function AdminNotificationRecipients() {
    const [recipients, setRecipients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newEmail, setNewEmail] = useState('');
    const [newLabel, setNewLabel] = useState('');
    const [isAdding, setIsAdding] = useState(false);
    const [error, setError] = useState('');

    const load = async () => {
        setLoading(true);
        try {
            const list = await base44.entities.AdminNotificationRecipient.list('-created_date');
            setRecipients(list || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const handleAdd = async () => {
        setError('');
        const email = newEmail.trim().toLowerCase();
        if (!isValidEmail(email)) {
            setError('כתובת מייל לא תקינה');
            return;
        }
        if (recipients.some(r => r.email?.toLowerCase() === email)) {
            setError('כתובת זו כבר קיימת ברשימה');
            return;
        }
        setIsAdding(true);
        try {
            await base44.entities.AdminNotificationRecipient.create({
                email,
                label: newLabel.trim() || undefined,
                is_active: true
            });
            setNewEmail('');
            setNewLabel('');
            await load();
        } catch (err) {
            setError('שגיאה בהוספה: ' + (err.message || ''));
        } finally {
            setIsAdding(false);
        }
    };

    const handleToggle = async (id, currentValue) => {
        try {
            await base44.entities.AdminNotificationRecipient.update(id, { is_active: !currentValue });
            await load();
        } catch (err) {
            alert('שגיאה בעדכון: ' + (err.message || ''));
        }
    };

    const handleDelete = async (id) => {
        try {
            await base44.entities.AdminNotificationRecipient.delete(id);
            await load();
        } catch (err) {
            alert('שגיאה במחיקה: ' + (err.message || ''));
        }
    };

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                    <div className="bg-indigo-50 p-2 rounded-lg">
                        <BellRing className="w-5 h-5 text-indigo-600" />
                    </div>
                    נמענים להתראות מנהל
                </CardTitle>
            </CardHeader>
            <CardContent className="p-8">
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 text-sm text-blue-900 leading-relaxed">
                    <strong>📬 לאיזה מיילים זה קשור?</strong>
                    <ul className="mt-2 mr-4 list-disc space-y-1">
                        <li>הרשמת עסק חדש / טיוטה / התקדמות חלקית</li>
                        <li>עסק שעודכן וממתין לאישור</li>
                        <li>עסק חדש במסלול חינמי 3 חודשים</li>
                        <li>הודעות שנשלחות דרך טופס "צור קשר" של עסק</li>
                    </ul>
                    <p className="mt-3 text-xs text-blue-700">
                        💡 אם הרשימה ריקה - יישלח לכתובות ברירת המחדל (g504155003@gmail.com, chevije.ga@gmail.com).
                    </p>
                </div>

                {/* טופס הוספה */}
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 mb-6">
                    <h4 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                        <Plus className="w-4 h-4 text-teal-600" />
                        הוסף נמען חדש
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-[1fr,1fr,auto] gap-3">
                        <Input
                            type="email"
                            placeholder="כתובת מייל"
                            value={newEmail}
                            onChange={(e) => setNewEmail(e.target.value)}
                            className="text-right [direction:ltr]"
                            disabled={isAdding}
                        />
                        <Input
                            type="text"
                            placeholder="תיאור (אופציונלי)"
                            value={newLabel}
                            onChange={(e) => setNewLabel(e.target.value)}
                            dir="rtl"
                            disabled={isAdding}
                        />
                        <Button
                            onClick={handleAdd}
                            disabled={isAdding || !newEmail.trim()}
                            className="bg-teal-600 hover:bg-teal-700 text-white"
                        >
                            {isAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4 ml-1" /> הוסף</>}
                        </Button>
                    </div>
                    {error && (
                        <p className="text-red-600 text-sm mt-2">{error}</p>
                    )}
                </div>

                {/* רשימה קיימת */}
                {loading ? (
                    <div className="flex justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                    </div>
                ) : recipients.length === 0 ? (
                    <div className="text-center py-8 text-slate-500">
                        <Mail className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                        <p>אין נמענים מוגדרים. ייעשה שימוש בכתובות ברירת המחדל.</p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {recipients.map(r => (
                            <div
                                key={r.id}
                                className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                                    r.is_active === false 
                                        ? 'bg-slate-50 border-slate-200 opacity-60' 
                                        : 'bg-white border-slate-200'
                                }`}
                            >
                                <div className="flex-1 min-w-0">
                                    <div className="font-medium text-slate-900 truncate" style={{ direction: 'ltr', textAlign: 'left' }}>
                                        {r.email}
                                    </div>
                                    {r.label && (
                                        <div className="text-xs text-slate-500 mt-0.5">{r.label}</div>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 flex-shrink-0">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-slate-600">
                                            {r.is_active === false ? 'מושבת' : 'פעיל'}
                                        </span>
                                        <Switch
                                            checked={r.is_active !== false}
                                            onCheckedChange={() => handleToggle(r.id, r.is_active !== false)}
                                        />
                                    </div>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button size="sm" variant="ghost" className="text-red-500 hover:text-red-700 hover:bg-red-50">
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent dir="rtl">
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>הסרת נמען</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    האם להסיר את הכתובת <strong>{r.email}</strong> מרשימת ההתראות?
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>ביטול</AlertDialogCancel>
                                                <AlertDialogAction
                                                    onClick={() => handleDelete(r.id)}
                                                    className="bg-red-600 hover:bg-red-700"
                                                >
                                                    הסר
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}