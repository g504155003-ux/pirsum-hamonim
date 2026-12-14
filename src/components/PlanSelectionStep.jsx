import React, { useState, useEffect } from 'react';
import { Check, Minus, ArrowRight, ArrowLeft, Lock, HelpCircle, X as XIcon, Crown } from 'lucide-react';
import { base44 } from '@/api/base44Client';

// Plan selection in the מ'חדש language (24.11.2026). Visual only: the prices, the settings they come from,
// the conditions (paymentEnabled / freeWithoutEmails / lockedToPremium) and onSelectPlan are unchanged.

const BannerExplainDialog = ({ open, onClose, bannerPrimaryPrice = 425, bannerSecondaryPrice = 285 }) => {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(10,30,55,0.6)] p-4" onClick={onClose}>
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[22px] bg-white shadow-2xl" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between border-b border-[rgba(17,69,122,0.1)] px-6 py-4">
                    <h3 className="text-[18px] font-black text-[#11457a]">הסבר על סוגי באנרים</h3>
                    <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full text-[#5b7593] hover:bg-[#eef3f9]"><XIcon className="h-5 w-5" /></button>
                </div>
                <div className="space-y-6 p-6">
                    <div>
                        <p className="mb-2 text-[15px] font-bold text-[#11457a]">באנר ראשי · {bannerPrimaryPrice} ₪ לחודש</p>
                        <img
                            src="https://media.base44.com/images/public/68bc9c6dd094981d49282e0d/4dbac9417_image.png"
                            alt="באנר ראשי"
                            className="w-full rounded-[14px] border border-[rgba(17,69,122,0.12)]"
                        />
                    </div>
                    <div>
                        <p className="mb-2 text-[15px] font-bold text-[#11457a]">באנר משני · {bannerSecondaryPrice} ₪ לחודש</p>
                        <img
                            src="https://media.base44.com/images/public/68bc9c6dd094981d49282e0d/233117613_image.png"
                            alt="באנר משני"
                            className="w-full rounded-[14px] border border-[rgba(17,69,122,0.12)]"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

function Feature({ children, off = false, light = false }) {
    return (
        <li className={`flex items-start gap-2.5 text-[14.5px] leading-snug ${off ? (light ? 'text-white/55' : 'text-[#9fb2c8]') : (light ? 'text-white' : 'text-[#2b3f55]')}`}>
            <span className={`mt-[1px] flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                off ? (light ? 'bg-white/10' : 'bg-[#eef3f9]') : (light ? 'bg-[#fbc403] text-[#11457a]' : 'bg-[#e8f6e1] text-[#2f7d14]')}`}>
                {off ? <Minus className="h-3 w-3" strokeWidth={3} /> : <Check className="h-3 w-3" strokeWidth={3} />}
            </span>
            <span>{children}</span>
        </li>
    );
}

// labels (optional, the new add-business flow 14.12.2026): { title, free, premium, note } — the plan buttons also send the business
export default function PlanSelectionStep({ onSelectPlan, onBack, paymentEnabled = false, freeWithoutEmails = false, lockedToPremium = false, labels = null }) {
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
    const premiumOn = paymentEnabled;
    // optional banner add-on (one of the two, like on the payment screen); passed on as the payment screen's initial choice
    const [banner, setBanner] = useState('none');
    const toggleBanner = (v) => setBanner((b) => (b === v ? 'none' : v));

    return (
        <div className="py-4" dir="rtl">
            <BannerExplainDialog open={showBannerDialog} onClose={() => setShowBannerDialog(false)} bannerPrimaryPrice={bannerPrimaryPrice} bannerSecondaryPrice={bannerSecondaryPrice} />

            {onBack && <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#5b7593] hover:text-[#11457a]">
                <ArrowRight className="h-4 w-4" />
                {labels?.back || 'חזור לעריכת פרטי העסק'}
            </button>}

            <div className="mb-6 mt-2 text-center">
                <h2 className="text-[26px] font-black leading-tight text-[#11457a] sm:text-[30px]">{labels?.title || 'בחר את מסלול הפרסום שלך'}</h2>
                {labels?.sub && <p className="mt-2 text-[15px] text-[#5b7593]">{labels.sub}</p>}
            </div>

            {/* wide, not tall (her review 24.11.2026): the premium card splits into price+perks | banners */}
            <div className="mx-auto grid max-w-[940px] items-stretch gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">

                {/* מסלול קהילתי / חינמי */}
                <div className={`flex flex-col rounded-[22px] border border-[rgba(17,69,122,0.14)] bg-white p-6 sm:p-7 ${lockedToPremium ? 'opacity-60 select-none' : ''}`}>
                    <span className="w-fit rounded-full bg-[#eef3f9] px-3 py-1 text-[12px] font-bold text-[#5b7593]">בסיסי</span>
                    <h3 className="mt-3 text-[20px] font-black text-[#11457a]">
                        {freeWithoutEmails ? 'פרסום חינמי - 3 חודשים' : 'מסלול קהילתי - בחינם'}
                    </h3>

                    {freeWithoutEmails ? (
                        <>
                            <div className="mt-4 flex items-baseline gap-1.5 border-b border-[rgba(17,69,122,0.1)] pb-5">
                                <span className="text-[44px] font-black leading-none text-[#11457a]">0₪</span>
                                <span className="text-[15px] font-bold text-[#5b7593]">/ 3 חודשים</span>
                            </div>
                            <p className="mt-5 text-[14.5px] leading-relaxed text-[#5b7593]">פרסום העסק שלך באתר למשך 3 חודשים, ללא עלות.</p>
                            <ul className="mb-6 mt-4 flex flex-grow flex-col gap-2.5">
                                <Feature>3 חודשי פרסום בסיסי</Feature>
                                <Feature off>ללא מיקום מועדף בעמוד הבית - חשיפה נמוכה יותר ללקוחות</Feature>
                                <Feature off>ללא הבלטת כרטיס העסק בעמוד הבית</Feature>
                            </ul>
                        </>
                    ) : (
                        <>
                            <p className="mt-4 text-[14.5px] leading-relaxed text-[#5b7593]">
                                הרעיון פשוט וחכם: במקום לשלם על פרסום, אתה מפנה את העסק שלך לאנשים שאתה מכיר — חברים, משפחה, קולגות — כך העסק שלך מגיע לקהל רחב בכוח המלצה אישית. כל חודש נדרשת לשלוח לפחות 7 מיילים.
                            </p>
                            <div className="ds-notice mt-4 p-3">
                                <p className="text-[13px] font-bold">200 העסקים הראשונים</p>
                                <p className="text-[13px]">ההצטרפות חינם למשך <strong>2 חודשים</strong> — ללא התחייבות להמשיך!</p>
                            </div>
                            <ul className="mt-4 flex flex-grow flex-col gap-2.5">
                                <Feature>שליחת לפחות 7 מיילים בחודש</Feature>
                                <Feature>המיילים נשלחים דרך מערכת האתר</Feature>
                                <Feature>תצוגה מקדימה לפני שליחה</Feature>
                            </ul>
                            <div className="mb-6 mt-5 border-t border-[rgba(17,69,122,0.1)] pt-4">
                                <div className="flex items-baseline gap-1.5">
                                    <span className="text-[28px] font-black text-[#11457a]">חינם</span>
                                    <span className="text-[14px] text-[#5b7593]">לחודשיים הראשונים</span>
                                </div>
                                <div className="text-[13.5px] text-[#5b7593]">
                                    לאחר מכן: <strong className="text-[#11457a]">9.90 ₪/לחודש</strong>{' '}
                                    <strong className="text-[#11457a]">בתשלום שנתי</strong>
                                    <span className="mr-1 text-[#9fb2c8] line-through">במקום 385 ₪</span>
                                </div>
                            </div>
                        </>
                    )}

                    {lockedToPremium ? (
                        <button type="button" disabled className="inline-flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-[#eef3f9] text-[15px] font-bold text-[#9fb2c8]">
                            <Lock className="h-4 w-4" />
                            לא זמין למעבר
                        </button>
                    ) : (
                        <button type="button" onClick={() => onSelectPlan('community')}
                            className={labels?.free ? 'inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#11457a] text-[16px] font-black text-white transition-opacity hover:opacity-90' : 'inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[rgba(17,69,122,0.25)] text-[16px] font-bold text-[#11457a] transition-colors hover:border-[#11457a]'}>
                            {labels?.free || 'בחר מסלול זה'}
                            <ArrowLeft className="h-4 w-4" />
                        </button>
                    )}
                </div>

                {/* מסלול פרמיום */}
                <div className={`relative flex flex-col rounded-[22px] p-6 sm:p-7 ${premiumOn
                    ? 'bg-[#11457a] text-white shadow-[0_16px_40px_rgba(17,69,122,0.28)]'
                    : 'select-none border border-[rgba(17,69,122,0.14)] bg-white opacity-70'}`}>
                    {premiumOn ? (
                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#fbc403] px-3 py-1 text-[12px] font-black text-[#11457a]">
                            <Crown className="h-3.5 w-3.5" strokeWidth={2.5} />פרימיום מורחב
                        </span>
                    ) : (
                        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#eef3f9] px-3 py-1 text-[12px] font-bold text-[#5b7593]">
                            <Lock className="h-3 w-3" /> בקרוב
                        </span>
                    )}
                    <h3 className={`mt-3 text-[20px] font-black ${premiumOn ? 'text-white' : 'text-[#11457a]'}`}>מסלול פרמיום - בתשלום</h3>

                    <div className="mt-4 grid flex-grow gap-5 lg:grid-cols-2">
                    <div>
                    <div className={`border-b pb-4 ${premiumOn ? 'border-white/15' : 'border-[rgba(17,69,122,0.1)]'}`}>
                        <div className="flex items-baseline gap-1.5">
                            <span className={`text-[15px] font-bold ${premiumOn ? 'text-white/75' : 'text-[#5b7593]'}`}>רק</span>
                            <span className={`text-[44px] font-black leading-none ${premiumOn ? 'text-[#fbc403]' : 'text-[#11457a]'}`}>{monthlyPrice}₪</span>
                            <span className={`text-[15px] font-bold ${premiumOn ? 'text-white/75' : 'text-[#5b7593]'}`}>/לחודש</span>
                        </div>
                        <div className={`mt-2 text-[13.5px] ${premiumOn ? 'text-white/75' : 'text-[#5b7593]'}`}>
                            <strong className={premiumOn ? 'text-white' : 'text-[#11457a]'}>{yearlyPrice} ₪ לשנה</strong>
                            <span className={`mr-1.5 line-through ${premiumOn ? 'text-white/45' : 'text-[#9fb2c8]'}`}>במקום {monthlyPrice * 12} ₪</span>
                        </div>
                    </div>

                    <p className={`mt-4 text-[14.5px] ${premiumOn ? 'text-white/85' : 'text-[#5b7593]'}`}>פרסום עסק ישיר ומהיר.</p>
                    <ul className="mt-4 flex flex-col gap-2.5">
                        <Feature light={premiumOn}>מיקום מועדף בעמוד הבית - חשיפה גבוהה ללקוחות</Feature>
                        <Feature light={premiumOn}>הבלטת כרטיס העסק בעמוד הבית</Feature>
                    </ul>
                    </div>

                    {/* תוספת באנרים */}
                    <div className={`self-start rounded-[16px] p-4 ${premiumOn ? 'bg-white/10' : 'bg-[#f4f7fb]'}`}>
                        <div className="mb-2.5 flex items-center justify-between gap-2">
                            <p className={`text-[13px] font-bold ${premiumOn ? 'text-white' : 'text-[#11457a]'}`}>אפשרויות פרסום בבאנר (אופציונלי)</p>
                            <button type="button" onClick={() => setShowBannerDialog(true)}
                                className={`inline-flex shrink-0 items-center gap-1 text-[12.5px] underline underline-offset-2 ${premiumOn ? 'text-[#fbc403]' : 'text-[#11457a]'}`}>
                                <HelpCircle className="h-3.5 w-3.5" />
                                מה זה?
                            </button>
                        </div>
                        <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="תוספת באנר">
                            {[['primary', 'באנר ראשי', bannerPrimaryPrice], ['secondary', 'באנר משני', bannerSecondaryPrice]].map(([value, label, price]) => {
                                const on = banner === value;
                                return (
                                    <button key={value} type="button" role="radio" aria-checked={on} disabled={!premiumOn}
                                        onClick={() => toggleBanner(value)}
                                        className={`flex items-center gap-2.5 rounded-[10px] border px-3 py-2 text-right text-[14px] transition-colors ${premiumOn
                                            ? (on ? 'border-[#fbc403] bg-[#fbc403]/15 text-white' : 'border-transparent bg-white/10 text-white hover:bg-white/15')
                                            : 'border-transparent bg-white text-[#2b3f55]'}`}>
                                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border-2 ${on ? 'border-[#fbc403] bg-[#fbc403] text-[#11457a]' : premiumOn ? 'border-white/50' : 'border-[#9fb2c8]'}`}>
                                            {on && <Check className="h-3 w-3" strokeWidth={3.5} />}
                                        </span>
                                        <span className="flex-1">{label}</span>
                                        <span className="font-black">{price} ₪</span>
                                    </button>
                                );
                            })}
                        </div>
                        <p className={`mt-2 text-[12px] ${premiumOn ? 'text-white/65' : 'text-[#9fb2c8]'}`}>הפרסום בבאנר הוא לחודש אחד בלבד</p>
                    </div>
                    </div>

                    {premiumOn ? (
                        <button type="button" onClick={() => onSelectPlan('premium', { banner })}
                            className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#fbc403] text-[16px] font-black text-[#11457a] transition-transform hover:-translate-y-0.5">
                            {labels?.premium ? (banner === 'none' ? labels.premium : `${labels.premium} + ${banner === 'primary' ? 'באנר ראשי' : 'באנר משני'}`) : banner === 'none' ? 'בחר מסלול זה' : `בחר מסלול זה + ${banner === 'primary' ? 'באנר ראשי' : 'באנר משני'}`}
                            <ArrowLeft className="h-4 w-4" />
                        </button>
                    ) : (
                        <button type="button" disabled className="mt-6 inline-flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-[#eef3f9] text-[15px] font-bold text-[#9fb2c8]">
                            <Lock className="h-4 w-4" />
                            בקרוב...
                        </button>
                    )}
                </div>
            </div>
            {labels?.note && <p className="mx-auto mt-5 max-w-[940px] text-center text-[13.5px] text-[#5b7593]">{labels.note}</p>}
        </div>
    );
}
