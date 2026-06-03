import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Check, X, Mail, Zap, ArrowRight, CreditCard, Lock, HelpCircle, X as XIcon } from 'lucide-react';
import { base44 } from '@/api/base44Client';

const BannerExplainDialog = ({ open, onClose, bannerPrimaryPrice = 425, bannerSecondaryPrice = 285 }) => {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between p-4 border-b">
                    <h3 className="text-lg font-bold text-slate-900">הסבר על סוגי באנרים</h3>
                    <button onClick={onClose} className="p-1 rounded-full hover:bg-slate-100 text-slate-500"><XIcon className="w-5 h-5" /></button>
                </div>
                <div className="p-4 space-y-5">
                    <div>
                        <p className="font-bold text-purple-800 mb-2">📌 באנר ראשי — {bannerPrimaryPrice} ₪ לחודש</p>
                        <img
                            src="https://media.base44.com/images/public/68bc9c6dd094981d49282e0d/4dbac9417_image.png"
                            alt="באנר ראשי"
                            className="w-full rounded-xl border border-slate-200 shadow"
                        />
                    </div>
                    <div>
                        <p className="font-bold text-purple-800 mb-2">📌 באנר משני — {bannerSecondaryPrice} ₪ לחודש</p>
                        <img
                            src="https://media.base44.com/images/public/68bc9c6dd094981d49282e0d/233117613_image.png"
                            alt="באנר משני"
                            className="w-full rounded-xl border border-slate-200 shadow"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default function PlanSelectionStep({ onSelectPlan, onBack, paymentEnabled = false, freeWithoutEmails = false, lockedToPremium = false }) {
    const [monthlyPrice, setMonthlyPrice] = useState(29);
    const [bannerPrimaryPrice, setBannerPrimaryPrice] = useState(425);
    const [bannerSecondaryPrice, setBannerSecondaryPrice] = useState(285);
    const [showBannerDialog, setShowBannerDialog] = useState(false);

    useEffect(() => {
        Promise.all([
            base44.entities.SystemSetting.filter({ key: 'premium_monthly_price' }).catch(() => []),
            base44.entities.SystemSetting.filter({ key: 'banner_primary_price' }).catch(() => []),
            base44.entities.SystemSetting.filter({ key: 'banner_secondary_price' }).catch(() => []),
        ]).then(([premiumSettings, primarySettings, secondarySettings]) => {
            if (premiumSettings?.[0]?.value) setMonthlyPrice(parseInt(premiumSettings[0].value));
            if (primarySettings?.[0]?.value) setBannerPrimaryPrice(parseInt(primarySettings[0].value));
            if (secondarySettings?.[0]?.value) setBannerSecondaryPrice(parseInt(secondarySettings[0].value));
        });
    }, []);

    const yearlyPrice = Math.round(monthlyPrice * 12 * 0.83);

    return (
        <div className="py-6" dir="rtl">
        <BannerExplainDialog open={showBannerDialog} onClose={() => setShowBannerDialog(false)} bannerPrimaryPrice={bannerPrimaryPrice} bannerSecondaryPrice={bannerSecondaryPrice} />
            <div className="mb-4">
                <Button variant="ghost" onClick={onBack} className="text-slate-400 hover:text-slate-600 text-sm">
                    <ArrowRight className="w-4 h-4 ml-1" />
                    חזור לעריכת פרטי העסק
                </Button>
            </div>

            <div className="text-center mb-8">
                <h2 className="text-2xl font-black text-slate-900 mb-2">בחר את מסלול הפרסום שלך</h2>
                <p className="text-slate-500">שני מסלולים שונים - בחר את המתאים לך ביותר</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto items-stretch">

                {/* מסלול קהילתי */}
                <div className={`relative border-2 rounded-2xl p-6 shadow-lg flex flex-col transition-all ${
                    lockedToPremium
                        ? 'border-slate-200 bg-white opacity-60 select-none'
                        : 'border-teal-400 bg-gradient-to-br from-teal-50 to-white'
                }`}>
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <span className="bg-teal-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                            ✨ בסיסי
                        </span>
                    </div>

                    <div className="flex items-center gap-2 mb-4">
                        <div className="bg-teal-100 p-2 rounded-lg">
                            <Mail className="w-5 h-5 text-teal-600" />
                        </div>
                        <h3 className="text-lg font-black text-teal-900">
                            {freeWithoutEmails ? 'פרסום חינמי - 3 חודשים' : 'מסלול קהילתי - בחינם'}
                        </h3>
                    </div>
                

                    {freeWithoutEmails ? (
                        <>
                            <div className="border-t border-b border-slate-100 py-4 mb-5">
                                <div className="flex items-baseline gap-1 mb-1">
                                    <span className="text-3xl font-black text-green-600">0₪</span>
                                    <span className="text-green-600 text-sm font-bold">/ 3 חודשים</span>
                                </div>
                            </div>

                            <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                                פרסום העסק שלך באתר למשך 3 חודשים, ללא עלות.<br />
                        
                            </p>

                            <div className="space-y-2 mb-5 flex-grow">
                                {['3 חודשי פרסום בסיסי',].map(f => (
                                    <div key={f} className="flex items-center gap-2 text-sm text-teal-800">
                                        <Check className="w-4 h-4 text-teal-500 flex-shrink-0" />
                                        <span>{f}</span>
                                    </div>
                                ))}
                                {['ללא מיקום מועדף בעמוד הבית - חשיפה נמוכה יותר ללקוחות', 'ללא הבלטת כרטיס העסק בעמוד הבית'].map(f => (
                                    <div key={f} className="flex items-center gap-2 text-sm text-slate-500">
                                        <X className="w-4 h-4 text-red-400 flex-shrink-0" />
                                        <span>{f}</span>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <>
                            <p className="text-sm text-slate-600 mb-3 leading-relaxed">
                                הרעיון פשוט וחכם: במקום לשלם על פרסום, אתה מפנה את העסק שלך לאנשים שאתה מכיר — חברים, משפחה, קולגות — כך העסק שלך מגיע לקהל רחב בכוח המלצה אישית. כל חודש נדרשת לשלוח לפחות 7 מיילים.
                            </p>

                            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
                                <p className="text-xs font-bold text-amber-800 mb-1">🎁 200 העסקים הראשונים</p>
                                <p className="text-xs text-amber-700">
                                    ההצטרפות חינם למשך <strong>2 חודשים</strong> — ללא התחייבות להמשיך!
                                </p>
                            </div>

                            <div className="space-y-2 mb-5 flex-grow">
                                {['שליחת לפחות 7 מיילים בחודש', 'המיילים נשלחים דרך מערכת האתר', 'תצוגה מקדימה לפני שליחה'].map(f => (
                                    <div key={f} className="flex items-center gap-2 text-sm text-teal-800">
                                        <Check className="w-4 h-4 text-teal-500 flex-shrink-0" />
                                        <span>{f}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="border-t border-teal-100 pt-4 mb-5">
                                <div className="flex items-baseline gap-1 mb-1">
                                    <span className="text-2xl font-black text-teal-700">חינם</span>
                                    <span className="text-teal-600 text-sm">לחודשיים הראשונים</span>
                                </div>
                                <div className="text-sm text-slate-500">
                                    לאחר מכן: <strong className="text-slate-700">9.90 ₪/לחודש</strong>{' '}
                                    <strong className="text-slate-700">בתשלום שנתי</strong>
                                    <span className="line-through text-slate-300 mr-1">במקום 385 ₪</span>
                                </div>
                            </div>
                        </>
                    )}

                    {lockedToPremium ? (
                        <Button disabled className="w-full bg-slate-200 text-slate-400 cursor-not-allowed rounded-xl h-11">
                            <Lock className="w-4 h-4 ml-2" />
                            לא זמין למעבר
                        </Button>
                    ) : (
                        <Button
                            onClick={() => onSelectPlan('community')}
                            className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl h-11 font-bold text-base"
                        >
                            בחר מסלול זה
                            <ArrowRight className="w-4 h-4 mr-2 rotate-180" />
                        </Button>
                    )}
                </div>

                {/* מסלול פרמיום */}
                <div className={`relative border-2 rounded-2xl p-6 transition-all flex flex-col ${
                    paymentEnabled
                        ? 'border-purple-400 bg-gradient-to-br from-purple-50 to-white shadow-lg'
                        : 'border-slate-200 bg-white opacity-70 select-none'
                }`}>
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        {paymentEnabled ? (
                            <span className="bg-purple-600 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                                <CreditCard className="w-3 h-3" />פרימיום מורחב
                            </span>
                        ) : (
                            <span className="bg-slate-600 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                                <Lock className="w-3 h-3" /> בקרוב
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-2 mb-4">
                        <div className={`p-2 rounded-lg ${paymentEnabled ? 'bg-purple-100' : 'bg-slate-100'}`}>
                            <Zap className={`w-5 h-5 ${paymentEnabled ? 'text-purple-600' : 'text-slate-600'}`} />
                        </div>
                        <h3 className={`text-lg font-black ${paymentEnabled ? 'text-purple-900' : 'text-slate-700'}`}>מסלול פרמיום - בתשלום</h3>
                    </div>

                    <div className="border-t border-b border-slate-100 py-4 mb-5">
                        <div className="flex items-baseline gap-1 mb-1">
                            <span className="text-xs font-bold text-green-600">רק </span>
                            <span className="text-3xl font-black text-green-600">{monthlyPrice}₪</span>
                            <span className="text-green-600 text-sm font-bold">/לחודש</span>
                        </div>
                        <div className="text-sm text-slate-400">
                             <strong className="text-slate-600">{yearlyPrice} ₪ לשנה</strong>
                            <span className="line-through text-slate-300 mr-1">במקום {monthlyPrice * 12} ₪</span>
                        </div>
                    </div>

                    <p className={`text-sm mb-4 ${paymentEnabled ? 'text-slate-600' : 'text-slate-500'}`}>
                        פרסום עסק ישיר ומהיר.
                    </p>

                    <div className="space-y-2 mb-4 flex-grow">
                        {['מיקום מועדף בעמוד הבית - חשיפה גבוהה ללקוחות', 'הבלטת כרטיס העסק בעמוד הבית'].map(f => (
                            <div key={f} className={`flex items-center gap-2 text-sm ${paymentEnabled ? 'text-purple-800' : 'text-slate-500'}`}>
                                <Check className={`w-4 h-4 flex-shrink-0 ${paymentEnabled ? 'text-purple-500' : 'text-slate-400'}`} />
                                <span>{f}</span>
                            </div>
                        ))}
                    </div>

                    {/* תוספת באנרים */}
                    <div className={`border rounded-xl p-3 mb-5 ${paymentEnabled ? 'border-purple-200 bg-purple-50/50' : 'border-slate-100 bg-slate-50'}`}>
                        <div className="flex items-center justify-between mb-2">
                            <p className={`text-xs font-bold ${paymentEnabled ? 'text-purple-800' : 'text-slate-500'}`}>🖼️ אפשרויות פרסום בבאנר (אופציונלי)</p>
                            <button
                                onClick={() => setShowBannerDialog(true)}
                                className="flex items-center gap-1 text-xs text-purple-600 hover:text-purple-800 underline"
                            >
                                <HelpCircle className="w-3.5 h-3.5" />
                                מה זה?
                            </button>
                        </div>
                        <div className="space-y-1.5">
                            <div className={`flex items-center justify-between text-sm rounded-lg px-2 py-1.5 ${paymentEnabled ? 'text-purple-800 bg-white border border-purple-100' : 'text-slate-400 bg-white border border-slate-100'}`}>
                                <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-purple-400" />באנר ראשי</span>
                                <span className="font-bold text-purple-700">{bannerPrimaryPrice} ₪</span>
                            </div>
                            <div className={`flex items-center justify-between text-sm rounded-lg px-2 py-1.5 ${paymentEnabled ? 'text-purple-800 bg-white border border-purple-100' : 'text-slate-400 bg-white border border-slate-100'}`}>
                                <span className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-purple-400" />באנר משני</span>
                                <span className="font-bold text-purple-700">{bannerSecondaryPrice} ₪</span>
                            </div>
                            <p className={`text-[10px] mt-1 ${paymentEnabled ? 'text-purple-600' : 'text-slate-400'}`}>⚠️ הפרסום בבאנר הוא לחודש אחד בלבד</p>
                        </div>
                    </div>

                    {paymentEnabled ? (
                        <Button
                            onClick={() => onSelectPlan('premium')}
                            className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-xl h-11 font-bold text-base"
                        >
                            בחר מסלול זה
                            <ArrowRight className="w-4 h-4 mr-2 rotate-180" />
                        </Button>
                    ) : (
                        <Button disabled className="w-full bg-slate-200 text-slate-400 cursor-not-allowed rounded-xl h-11">
                            <Lock className="w-4 h-4 ml-2" />
                            בקרוב...
                        </Button>
                    )}
                </div>

            </div>

            <div className="text-center mt-6">
                <Button variant="ghost" onClick={onBack} className="text-slate-400 hover:text-slate-600 text-sm">
                    <ArrowRight className="w-4 h-4 ml-1" />
                    חזור לעריכת פרטי העסק
                </Button>
            </div>
        </div>
    );
}