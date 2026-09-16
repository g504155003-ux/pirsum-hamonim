import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Mail, Bell, BellOff, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { TOGGLES, colorMap } from '@/components/dashboard/NotificationPreferencesModal';

export default function NotificationPreferencesPage() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(true);
    const [businessName, setBusinessName] = useState('');
    const [prefs, setPrefs] = useState({});
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [touched, setTouched] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const emailParam = urlParams.get('email');
        if (!emailParam) {
            navigate('/');
            return;
        }
        const em = decodeURIComponent(emailParam);
        setEmail(em);
        loadPrefs(em);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const loadPrefs = async (em) => {
        try {
            const res = await base44.functions.invoke('manageNotifPrefsByEmail', { email: em });
            const data = res?.data || res;
            if (!data || data.error) throw new Error(data?.error || 'שגיאה');
            if (!data.isOwner) {
                // לא בעל עסק — הפנה לעמוד ההסרה הרגיל
                navigate(`/unsubscribe?email=${encodeURIComponent(em)}`, { replace: true });
                return;
            }
            setBusinessName(data.businessName || '');
            setPrefs(data.prefs || {});
        } catch (e) {
            setError(e.message || 'שגיאה בטעינת ההגדרות');
        } finally {
            setLoading(false);
        }
    };

    const masterEnabled = prefs.notif_master_enabled !== false;

    const handleChange = (key, value) => {
        setTouched(true);
        setSaved(false);
        setPrefs(prev => ({ ...prev, [key]: value }));
    };

    const handleMaster = (value) => {
        setTouched(true);
        setSaved(false);
        setPrefs(prev => ({ ...prev, notif_master_enabled: value }));
    };

    const handleSave = async () => {
        setSaving(true);
        setError('');
        try {
            // מצרפים את הטוקן החתום מקישור המייל (אם קיים) — מאפשר שמירה גם ללא התחברות
            const urlToken = new URLSearchParams(window.location.search).get('t');
            const res = await base44.functions.invoke('manageNotifPrefsByEmail', { email, prefs, token: urlToken });
            const data = res?.data || res;
            if (data?.updated) {
                setPrefs(data.prefs);
                setSaved(true);
                setTouched(false);
            } else {
                throw new Error(data?.error || 'שמירה נכשלה');
            }
        } catch (e) {
            setError(e.message || 'שגיאה בשמירה');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="container mx-auto py-20 px-4 flex justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
            </div>
        );
    }

    return (
        <div className="container mx-auto py-12 px-4" dir="rtl">
            <div className="max-w-2xl mx-auto">
                <Card className="card-modern">
                    <CardHeader className="text-center">
                        <div className="mx-auto w-16 h-16 rounded-full bg-teal-100 flex items-center justify-center mb-3">
                            <Bell className="w-8 h-8 text-teal-600" />
                        </div>
                        <CardTitle className="text-2xl font-bold">
                            התראות מערכת{businessName ? ` — ${businessName}` : ''}
                        </CardTitle>
                        <p className="text-slate-500 text-sm mt-2">
                            בחר אילו מיילים תרצה לקבל מהאתר. ניתן לכבות את הכל במתג הראשי למטה.
                        </p>
                        <p className="text-xs text-slate-400 mt-1">המייל: {email}</p>
                    </CardHeader>
                    <CardContent>
                        {saved && (
                            <div className="flex items-center gap-2 text-green-700 bg-green-50 p-3 rounded-lg mb-4">
                                <CheckCircle className="w-5 h-5" />
                                <span>ההגדרות נשמרו בהצלחה.</span>
                            </div>
                        )}
                        {error && (
                            <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg mb-4">
                                <AlertCircle className="w-5 h-5" />
                                <span>{error}</span>
                            </div>
                        )}

                        <div className="space-y-3 py-2">
                            {TOGGLES.map(({ key, icon: Icon, color, title, desc }) => {
                                const c = colorMap[color];
                                const enabled = masterEnabled && prefs[key];
                                return (
                                    <div
                                        key={key}
                                        className={`rounded-xl border p-4 flex items-start justify-between gap-3 transition-opacity ${c.bg} ${c.border} ${!masterEnabled ? 'opacity-50' : ''}`}
                                    >
                                        <div className="flex items-start gap-3 flex-1">
                                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${c.icon}`}>
                                                <Icon className="w-5 h-5" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="font-bold text-slate-800 text-sm">{title}</div>
                                                <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">{desc}</div>
                                            </div>
                                        </div>
                                        <Switch
                                            checked={enabled}
                                            disabled={!masterEnabled}
                                            onCheckedChange={(v) => handleChange(key, v)}
                                        />
                                    </div>
                                );
                            })}
                        </div>

                        <div className={`rounded-xl border-2 p-4 flex items-center justify-between gap-3 transition-colors mt-3 ${masterEnabled ? 'bg-teal-50 border-teal-300' : 'bg-red-50 border-red-300'}`}>
                            <div className="flex items-center gap-3">
                                {masterEnabled ? (
                                    <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-teal-100 text-teal-600">
                                        <Mail className="w-5 h-5" />
                                    </div>
                                ) : (
                                    <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-red-100 text-red-600">
                                        <BellOff className="w-5 h-5" />
                                    </div>
                                )}
                                <div>
                                    <div className="font-bold text-slate-800 text-sm">
                                        {masterEnabled ? 'קבלת כל המיילים פעילה' : 'כל המיילים כבויים'}
                                    </div>
                                    <div className="text-xs text-slate-500 mt-0.5">
                                        {masterEnabled ? 'כיבוי יחסום את כל סוגי המיילים מהאתר' : 'הדלקה תאפשר את כל סוגי המיילים שנבחרו למעלה'}
                                    </div>
                                </div>
                            </div>
                            <Switch checked={masterEnabled} onCheckedChange={handleMaster} />
                        </div>

                        <div className="flex justify-end gap-2 pt-4">
                            <Button onClick={handleSave} disabled={saving || !touched} className="bg-teal-600 hover:bg-teal-700">
                                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                                שמור הגדרות
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}