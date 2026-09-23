import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Newspaper } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Bell, Mail, MessageCircle, Trash2, RefreshCw, Users, Loader2, Save } from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

export default function AdminNewsletterManager() {
    const [subscribers, setSubscribers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [bannerEnabled, setBannerEnabled] = useState(false);
    const [bannerConfig, setBannerConfig] = useState({
        title: 'ניוזלטר המבצעים של פרסום המונים',
        description: 'הצטרפו לניוזלטר המבצעים וקבלו רק מבצעים והטבות שמתפרסמים באתר.',
        cta_text: 'אני רוצה להצטרף',
    });
    const [bannerSettingId, setBannerSettingId] = useState(null);
    const [bannerEnabledId, setBannerEnabledId] = useState(null);

    const loadData = async () => {
        setIsLoading(true);
        const [subs, enabledSettings, configSettings] = await Promise.all([
            base44.entities.NewsletterSubscriber.list('-created_date', 200).catch(() => []),
            base44.entities.SystemSetting.filter({ key: 'newsletter_banner_enabled' }).catch(() => []),
            base44.entities.SystemSetting.filter({ key: 'newsletter_banner_config' }).catch(() => []),
        ]);

        setSubscribers(subs || []);

        if (enabledSettings?.[0]) {
            setBannerEnabled(enabledSettings[0].is_enabled === true);
            setBannerEnabledId(enabledSettings[0].id);
        }

        if (configSettings?.[0]?.value) {
            try {
                const parsed = JSON.parse(configSettings[0].value);
                setBannerConfig(prev => ({ ...prev, ...parsed }));
                setBannerSettingId(configSettings[0].id);
            } catch {}
        }
        setIsLoading(false);
    };

    useEffect(() => { loadData(); }, []);

    const handleToggleBanner = async (checked) => {
        setBannerEnabled(checked);
        if (bannerEnabledId) {
            await base44.entities.SystemSetting.update(bannerEnabledId, { is_enabled: checked });
        } else {
            const s = await base44.entities.SystemSetting.create({ key: 'newsletter_banner_enabled', is_enabled: checked, description: 'האם להציג באנר ניוזלטר בעמוד הבית במקום שורת החיפוש' });
            setBannerEnabledId(s.id);
        }
    };

    const handleSaveConfig = async () => {
        setIsSaving(true);
        const value = JSON.stringify(bannerConfig);
        if (bannerSettingId) {
            await base44.entities.SystemSetting.update(bannerSettingId, { value });
        } else {
            const s = await base44.entities.SystemSetting.create({ key: 'newsletter_banner_config', value, description: 'תצורת באנר הניוזלטר' });
            setBannerSettingId(s.id);
        }
        setIsSaving(false);
        alert('✅ ההגדרות נשמרו בהצלחה!');
    };

    const handleDeleteSubscriber = async (id) => {
        if (!confirm('למחוק מנוי זה?')) return;
        await base44.entities.NewsletterSubscriber.delete(id);
        setSubscribers(prev => prev.filter(s => s.id !== id));
    };

    const emailSubs = subscribers.filter(s => s.subscription_type === 'email');
    const whatsappSubs = subscribers.filter(s => s.subscription_type === 'whatsapp');
    const verifiedEmails = emailSubs.filter(s => s.is_verified && s.is_active);

    if (isLoading) {
        return (
            <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                <CardContent className="p-8 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-teal-500 mx-auto" />
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                    <div className="bg-teal-50 p-2 rounded-lg"><Bell className="w-5 h-5 text-teal-600" /></div>
                    ניוזלטר מבצעים
                    <span className="bg-slate-900 text-white text-sm px-3 py-1 rounded-full font-bold">{subscribers.length} מנויים</span>
                </CardTitle>
            </CardHeader>
            <CardContent className="p-8 space-y-8">

                {/* ניהול הניוזלטר השבועי */}
                <Link
                    to="/AdminWeeklyNewsletter"
                    className="flex items-center justify-between gap-4 p-5 bg-gradient-to-l from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 text-white rounded-2xl shadow-md transition-all group"
                >
                    <div className="flex items-center gap-3">
                        <div className="bg-white/15 p-2.5 rounded-xl group-hover:scale-105 transition-transform">
                            <Newspaper className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">ניהול הניוזלטר השבועי</h3>
                            <p className="text-sm text-teal-100 mt-0.5">עיצוב עמוד שער, הפקת PDF שבועי של המבצעים ושליחה למנויים במייל ובוואטסאפ</p>
                        </div>
                    </div>
                    <span className="text-2xl text-white/70 group-hover:translate-x-[-4px] transition-transform">←</span>
                </Link>

                {/* Toggle באנר */}
                <div className="flex items-center justify-between p-4 bg-teal-50 rounded-xl border-2 border-teal-200">
                    <div>
                        <h3 className="font-bold text-teal-900">הצג באנר ניוזלטר בעמוד הבית</h3>
                        <p className="text-sm text-teal-700 mt-0.5">כאשר מופעל, שורת החיפוש תוחלף בבאנר ההרשמה לניוזלטר.</p>
                    </div>
                    <Switch
                        checked={bannerEnabled}
                        onCheckedChange={handleToggleBanner}
                        className="data-[state=checked]:bg-teal-600"
                    />
                </div>

                {/* עריכת תוכן הבאנר */}
                <div className="space-y-4">
                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                        <span className="w-6 h-6 bg-slate-900 text-white rounded-full text-xs flex items-center justify-center font-bold">1</span>
                        עריכת תוכן הבאנר
                    </h3>
                    <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                        <div>
                            <label className="text-xs font-bold text-slate-600 mb-1 block">כותרת</label>
                            <Input
                                value={bannerConfig.title}
                                onChange={e => setBannerConfig(p => ({ ...p, title: e.target.value }))}
                                placeholder="כותרת הבאנר"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-600 mb-1 block">תיאור</label>
                            <Input
                                value={bannerConfig.description}
                                onChange={e => setBannerConfig(p => ({ ...p, description: e.target.value }))}
                                placeholder="טקסט הסבר"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-600 mb-1 block">טקסט כפתור</label>
                            <Input
                                value={bannerConfig.cta_text}
                                onChange={e => setBannerConfig(p => ({ ...p, cta_text: e.target.value }))}
                                placeholder="טקסט כפתור"
                            />
                        </div>
                        <Button onClick={handleSaveConfig} disabled={isSaving} className="bg-teal-600 hover:bg-teal-700 text-white font-bold w-full">
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin ml-2" /> : <Save className="w-4 h-4 ml-2" />}
                            שמור הגדרות
                        </Button>
                    </div>
                </div>

                {/* סטטיסטיקות */}
                <div className="grid grid-cols-3 gap-4">
                    <div className="bg-teal-50 rounded-xl p-4 text-center border border-teal-100">
                        <div className="text-2xl font-black text-teal-700">{verifiedEmails.length}</div>
                        <div className="text-xs text-teal-600 font-medium mt-1">מיילים מאומתים</div>
                    </div>
                    <div className="bg-green-50 rounded-xl p-4 text-center border border-green-100">
                        <div className="text-2xl font-black text-green-700">{whatsappSubs.filter(s => s.is_active).length}</div>
                        <div className="text-xs text-green-600 font-medium mt-1">מנויי WhatsApp</div>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-4 text-center border border-slate-200">
                        <div className="text-2xl font-black text-slate-700">{emailSubs.filter(s => !s.is_verified).length}</div>
                        <div className="text-xs text-slate-500 font-medium mt-1">ממתינים לאימות</div>
                    </div>
                </div>

                {/* רשימת מנויים */}
                <div>
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="font-bold text-slate-900 flex items-center gap-2">
                            <Users className="w-4 h-4" />
                            רשימת מנויים ({subscribers.length})
                        </h3>
                        <Button variant="outline" size="sm" onClick={loadData}>
                            <RefreshCw className="w-4 h-4 ml-1" /> רענן
                        </Button>
                    </div>

                    {subscribers.length === 0 ? (
                        <div className="text-center py-8 text-slate-400">
                            <Bell className="w-10 h-10 mx-auto mb-2 opacity-30" />
                            <p>אין מנויים עדיין</p>
                        </div>
                    ) : (
                        <div className="space-y-2 max-h-80 overflow-y-auto">
                            {subscribers.map(sub => (
                                <div key={sub.id} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors">
                                    <div className="flex items-center gap-3">
                                        {sub.subscription_type === 'email' ? (
                                            <Mail className="w-4 h-4 text-teal-500 flex-shrink-0" />
                                        ) : (
                                            <MessageCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                                        )}
                                        <div>
                                            <div className="font-medium text-sm text-slate-900" dir="ltr">
                                                {sub.email || sub.whatsapp}
                                            </div>
                                            <div className="text-xs text-slate-400">
                                                {sub.created_date ? format(new Date(sub.created_date), 'd בMMM yyyy', { locale: he }) : ''}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {sub.subscription_type === 'email' ? (
                                            sub.is_verified ? (
                                                <Badge className="bg-green-100 text-green-700 border-green-200 text-xs">מאומת</Badge>
                                            ) : (
                                                <Badge variant="outline" className="text-xs text-amber-600 border-amber-200 bg-amber-50">ממתין לאימות</Badge>
                                            )
                                        ) : (
                                            <Badge className="bg-green-100 text-green-700 border-green-200 text-xs">WhatsApp</Badge>
                                        )}
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-7 w-7 p-0 text-red-400 hover:text-red-600 hover:bg-red-50"
                                            onClick={() => handleDeleteSubscriber(sub.id)}
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}