import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, Shield, DollarSign } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';

export default function AdminSystemSettings() {
    const [aiOnboardingEnabled, setAiOnboardingEnabled] = useState(true);
    const [paymentPlanEnabled, setPaymentPlanEnabled] = useState(false);
    const [freeWithoutEmailsEnabled, setFreeWithoutEmailsEnabled] = useState(false);
    const [hideBusinessCounts, setHideBusinessCounts] = useState(false);
    const [whatsappFloatingEnabled, setWhatsappFloatingEnabled] = useState(false);
    const [useGmailForPromotion, setUseGmailForPromotion] = useState(false);
    const [heroJoinBoxEnabled, setHeroJoinBoxEnabled] = useState(false);
    const [premiumMonthlyPrice, setPremiumMonthlyPrice] = useState(29);
    const [isSavingPrice, setIsSavingPrice] = useState(false);
    const [bannerPrimaryPrice, setBannerPrimaryPrice] = useState(425);
    const [bannerSecondaryPrice, setBannerSecondaryPrice] = useState(285);
    const [isSavingBannerPrices, setIsSavingBannerPrices] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            const [ai, payment, freeNoEmail, hideCounts, whatsapp, gmail, price, bannerP, bannerS, heroJoin] = await Promise.all([
                base44.entities.SystemSetting.filter({ key: 'enable_ai_onboarding' }).catch(() => []),
                base44.entities.SystemSetting.filter({ key: 'enable_payment_plan' }).catch(() => []),
                base44.entities.SystemSetting.filter({ key: 'enable_free_without_emails' }).catch(() => []),
                base44.entities.SystemSetting.filter({ key: 'hide_business_counts' }).catch(() => []),
                base44.entities.SystemSetting.filter({ key: 'whatsapp_floating_enabled' }).catch(() => []),
                base44.entities.SystemSetting.filter({ key: 'use_gmail_for_promotion' }).catch(() => []),
                base44.entities.SystemSetting.filter({ key: 'premium_monthly_price' }).catch(() => []),
                base44.entities.SystemSetting.filter({ key: 'banner_primary_price' }).catch(() => []),
                base44.entities.SystemSetting.filter({ key: 'banner_secondary_price' }).catch(() => []),
                base44.entities.SystemSetting.filter({ key: 'hero_join_box_enabled' }).catch(() => []),
            ]);
            if (ai?.[0]) setAiOnboardingEnabled(ai[0].is_enabled !== false);
            if (payment?.[0]) setPaymentPlanEnabled(payment[0].is_enabled === true);
            if (freeNoEmail?.[0]) setFreeWithoutEmailsEnabled(freeNoEmail[0].is_enabled === true);
            if (hideCounts?.[0]) setHideBusinessCounts(hideCounts[0].is_enabled === true);
            if (whatsapp?.[0]) setWhatsappFloatingEnabled(whatsapp[0].is_enabled === true);
            if (gmail?.[0]) setUseGmailForPromotion(gmail[0].is_enabled === true);
            if (price?.[0]?.value) setPremiumMonthlyPrice(parseInt(price[0].value));
            if (bannerP?.[0]?.value) setBannerPrimaryPrice(parseInt(bannerP[0].value));
            if (bannerS?.[0]?.value) setBannerSecondaryPrice(parseInt(bannerS[0].value));
            if (heroJoin?.[0]) setHeroJoinBoxEnabled(heroJoin[0].is_enabled === true);
            setIsLoading(false);
        };
        load();
    }, []);

    const toggleSetting = async (key, checked, setter) => {
        const settings = await base44.entities.SystemSetting.filter({ key });
        if (settings?.length > 0) {
            await base44.entities.SystemSetting.update(settings[0].id, { is_enabled: checked });
        } else {
            await base44.entities.SystemSetting.create({ key, is_enabled: checked });
        }
        setter(checked);
    };

    const handleSavePremiumPrice = async () => {
        setIsSavingPrice(true);
        try {
            const settings = await base44.entities.SystemSetting.filter({ key: 'premium_monthly_price' });
            if (settings?.length > 0) {
                await base44.entities.SystemSetting.update(settings[0].id, { value: String(premiumMonthlyPrice) });
            } else {
                await base44.entities.SystemSetting.create({ key: 'premium_monthly_price', value: String(premiumMonthlyPrice) });
            }
            alert(`✅ מחיר הפרמיום עודכן ל-${premiumMonthlyPrice} ₪/חודש`);
        } catch { alert("שגיאה בעדכון המחיר."); }
        finally { setIsSavingPrice(false); }
    };

    const handleSaveBannerPrices = async () => {
        setIsSavingBannerPrices(true);
        try {
            const [primarySettings, secondarySettings] = await Promise.all([
                base44.entities.SystemSetting.filter({ key: 'banner_primary_price' }),
                base44.entities.SystemSetting.filter({ key: 'banner_secondary_price' }),
            ]);
            if (primarySettings?.length > 0) {
                await base44.entities.SystemSetting.update(primarySettings[0].id, { value: String(bannerPrimaryPrice) });
            } else {
                await base44.entities.SystemSetting.create({ key: 'banner_primary_price', value: String(bannerPrimaryPrice) });
            }
            if (secondarySettings?.length > 0) {
                await base44.entities.SystemSetting.update(secondarySettings[0].id, { value: String(bannerSecondaryPrice) });
            } else {
                await base44.entities.SystemSetting.create({ key: 'banner_secondary_price', value: String(bannerSecondaryPrice) });
            }
            alert(`✅ מחירי הבאנרים עודכנו: ראשי ${bannerPrimaryPrice} ₪, משני ${bannerSecondaryPrice} ₪`);
        } catch { alert("שגיאה בעדכון מחירי הבאנרים."); }
        finally { setIsSavingBannerPrices(false); }
    };

    if (isLoading) {
        return (
            <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
                <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                    <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                        <div className="bg-slate-100 p-2 rounded-lg"><Shield className="w-5 h-5 text-slate-600" /></div>
                        הגדרות מערכת
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-8">
                    <div className="flex items-center justify-center py-16">
                        <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="border-0 shadow-sm bg-white rounded-3xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 pb-4 bg-slate-50/50">
                <CardTitle className="flex items-center gap-2 text-slate-900 text-xl font-bold">
                    <div className="bg-slate-100 p-2 rounded-lg"><Shield className="w-5 h-5 text-slate-600" /></div>
                    הגדרות מערכת
                </CardTitle>
            </CardHeader>
            <CardContent className="p-8">
                <div className="space-y-4 max-w-xl">
                    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                        <div>
                            <h3 className="font-bold text-slate-900">אפשר הוספת עסק ע"י נציג AI</h3>
                            <p className="text-sm text-slate-500">כאשר כבוי, האפשרות תוסר מלוח הבקרה ותישאר רק הוספה ידנית.</p>
                        </div>
                        <Switch checked={aiOnboardingEnabled} onCheckedChange={c => toggleSetting('enable_ai_onboarding', c, setAiOnboardingEnabled)} />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-purple-50 rounded-xl border border-purple-200">
                        <div>
                            <h3 className="font-bold text-purple-900 flex items-center gap-2">💳 הפעל מסלול פרסום בתשלום</h3>
                            <p className="text-sm text-purple-700">כאשר מופעל, יופיע מסלול פרמיום לצד המסלול הקהילתי בשלב הרישום.</p>
                            <p className="text-xs text-purple-500 mt-1">מסלול זה אינו דורש שליחת מיילים — תשלום מחליף את הדרישה.</p>
                        </div>
                        <Switch checked={paymentPlanEnabled} onCheckedChange={c => toggleSetting('enable_payment_plan', c, setPaymentPlanEnabled)} className="data-[state=checked]:bg-purple-600" />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-xl border-2 border-emerald-300">
                        <div className="flex-1">
                            <h3 className="font-bold text-emerald-900 flex items-center gap-2">🎁 פרסום חינמי ללא שליחת מיילים</h3>
                            <p className="text-sm text-emerald-700 mt-1">כאשר מופעל, מסלול הפרסום החינמי בשלב 2 של הרישום יוצע <strong>ללא דרישת 7 מיילים</strong> - העסקים יקבלו 3 חודשי פרסום במתנה לאחר אישור המנהל.</p>
                        </div>
                        <Switch checked={freeWithoutEmailsEnabled} onCheckedChange={c => toggleSetting('enable_free_without_emails', c, setFreeWithoutEmailsEnabled)} className="data-[state=checked]:bg-emerald-600" />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-amber-50 rounded-xl border border-amber-200">
                        <div>
                            <h3 className="font-bold text-amber-900 flex items-center gap-2">🙈 הסתר מספרי עסקים בעמוד הבית</h3>
                            <p className="text-sm text-amber-700">כאשר מופעל, יוסתרו הריבועים "עסקים פעילים" ו"כבר X+ עסקים הצטרפו" מעמוד הבית.</p>
                        </div>
                        <Switch checked={hideBusinessCounts} onCheckedChange={c => toggleSetting('hide_business_counts', c, setHideBusinessCounts)} className="data-[state=checked]:bg-amber-600" />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-[#25D366]/10 rounded-xl border-2 border-[#25D366]/30">
                        <div>
                            <h3 className="font-bold text-slate-900 flex items-center gap-2">💬 הצג כפתור צף לוואטסאפ בכל האתר</h3>
                            <p className="text-sm text-slate-700">כאשר מופעל, יוצג כפתור וואטסאפ צף ירוק בפינה הימנית-תחתונה.</p>
                            <p className="text-xs text-slate-500 mt-1">המספר: 053-522-0700</p>
                        </div>
                        <Switch checked={whatsappFloatingEnabled} onCheckedChange={c => toggleSetting('whatsapp_floating_enabled', c, setWhatsappFloatingEnabled)} className="data-[state=checked]:bg-[#25D366]" />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-slate-900 rounded-xl border-2 border-teal-500/40">
                        <div>
                            <h3 className="font-bold text-white flex items-center gap-2">🎁 הצג ריבוע "בעל עסק? הצטרף אלינו!" במקום שורת החיפוש</h3>
                            <p className="text-sm text-slate-300">כאשר מופעל, במקום שורת החיפוש בעמוד הבית יוצג הריבוע הכהה עם ההצטרפות.</p>
                        </div>
                        <Switch checked={heroJoinBoxEnabled} onCheckedChange={c => toggleSetting('hero_join_box_enabled', c, setHeroJoinBoxEnabled)} className="data-[state=checked]:bg-teal-500" />
                    </div>
                    <div className="flex items-center justify-between p-4 bg-blue-50 rounded-xl border border-blue-200">
                        <div>
                            <h3 className="font-bold text-blue-900 flex items-center gap-2">📧 שלח מיילים פרסומיים דרך Gmail של בעל העסק</h3>
                            <p className="text-sm text-blue-700">כאשר מופעל, מיילים פרסומיים ובקשות המלצה יישלחו דרך חשבון Gmail האישי של כל בעל עסק.</p>
                            <p className="text-xs text-blue-500 mt-1">⚠️ אם בעל עסק לא חיבר Gmail — המייל לא יישלח.</p>
                        </div>
                        <Switch checked={useGmailForPromotion} onCheckedChange={c => toggleSetting('use_gmail_for_promotion', c, setUseGmailForPromotion)} className="data-[state=checked]:bg-blue-600" />
                    </div>

                    {/* מחיר פרמיום */}
                    <div className="p-4 bg-purple-50 rounded-xl border border-purple-200">
                        <h3 className="font-bold text-purple-900 flex items-center gap-2 mb-3">
                            <DollarSign className="w-4 h-4" />
                            מחיר מסלול פרמיום (לחודש)
                        </h3>
                        <p className="text-xs text-purple-600 mb-3">המחיר לחודש אחד. מחירי 3/6/12 חודשים יחושבו אוטומטית עם הנחות.</p>
                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2 flex-1 max-w-xs">
                                <Input type="number" min="1" value={premiumMonthlyPrice} onChange={e => setPremiumMonthlyPrice(Math.max(1, parseInt(e.target.value) || 29))} className="w-24 text-center font-bold text-lg" />
                                <span className="text-purple-700 font-semibold">₪/חודש</span>
                            </div>
                            <div className="text-xs text-slate-500 flex-1">
                                <div>3 חודשים: <strong>{Math.round(premiumMonthlyPrice * 3 * 0.95)} ₪</strong> (5% הנחה)</div>
                                <div>6 חודשים: <strong>{Math.round(premiumMonthlyPrice * 6 * 0.88)} ₪</strong> (12% הנחה)</div>
                                <div>שנה: <strong>{Math.round(premiumMonthlyPrice * 12 * 0.83)} ₪</strong> (17% הנחה)</div>
                            </div>
                            <Button onClick={handleSavePremiumPrice} disabled={isSavingPrice} className="bg-purple-600 hover:bg-purple-700 text-white" size="sm">
                                {isSavingPrice ? <Loader2 className="w-4 h-4 animate-spin" /> : 'שמור'}
                            </Button>
                        </div>
                    </div>

                    {/* מחירי באנרים */}
                    <div className="p-4 bg-purple-50 rounded-xl border border-purple-200">
                        <h3 className="font-bold text-purple-900 flex items-center gap-2 mb-3">
                            <DollarSign className="w-4 h-4" />
                            מחירי באנרים (לחודש אחד)
                        </h3>
                        <p className="text-xs text-purple-600 mb-3">מחירים אלה מוצגים בשלב בחירת המסלול ובעמוד התשלום.</p>
                        <div className="space-y-3">
                            <div className="flex items-center gap-3">
                                <label className="text-sm font-medium text-purple-800 w-28">באנר ראשי:</label>
                                <Input type="number" min="1" value={bannerPrimaryPrice} onChange={e => setBannerPrimaryPrice(Math.max(1, parseInt(e.target.value) || 425))} className="w-24 text-center font-bold" />
                                <span className="text-purple-700 font-semibold text-sm">₪</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <label className="text-sm font-medium text-purple-800 w-28">באנר משני:</label>
                                <Input type="number" min="1" value={bannerSecondaryPrice} onChange={e => setBannerSecondaryPrice(Math.max(1, parseInt(e.target.value) || 285))} className="w-24 text-center font-bold" />
                                <span className="text-purple-700 font-semibold text-sm">₪</span>
                            </div>
                            <Button onClick={handleSaveBannerPrices} disabled={isSavingBannerPrices} className="bg-purple-600 hover:bg-purple-700 text-white" size="sm">
                                {isSavingBannerPrices ? <Loader2 className="w-4 h-4 animate-spin" /> : 'שמור מחירי באנרים'}
                            </Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}