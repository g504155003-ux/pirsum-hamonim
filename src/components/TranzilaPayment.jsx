import React, { useState, useEffect, useRef } from 'react';
import { tranzilaCreateHandshake } from '@/functions/tranzilaCreateHandshake';
import { Loader2, AlertCircle, CheckCircle, Check, Lock, ShieldCheck, Mail, HelpCircle, X as XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
                        <img src="https://media.base44.com/images/public/68bc9c6dd094981d49282e0d/4dbac9417_image.png" alt="באנר ראשי" className="w-full rounded-xl border border-slate-200 shadow" />
                    </div>
                    <div>
                        <p className="font-bold text-purple-800 mb-2">📌 באנר משני — {bannerSecondaryPrice} ₪ לחודש</p>
                        <img src="https://media.base44.com/images/public/68bc9c6dd094981d49282e0d/233117613_image.png" alt="באנר משני" className="w-full rounded-xl border border-slate-200 shadow" />
                    </div>
                </div>
            </div>
        </div>
    );
};


function buildPlans(monthlyPrice) {
    const p1 = monthlyPrice;
    const p3 = Math.round(p1 * 3 * 0.95);
    const p6 = Math.round(p1 * 6 * 0.88);
    const p12 = Math.round(p1 * 12 * 0.83);
    return [
        { months: 1, price: p1, label: 'חודש אחד', badge: null },
        { months: 3, price: p3, label: '3 חודשים', badge: `חיסכון ${Math.round((1 - p3/(p1*3))*100)}%` },
        { months: 6, price: p6, label: '6 חודשים', badge: `חיסכון ${Math.round((1 - p6/(p1*6))*100)}%` },
        { months: 12, price: p12, label: 'שנה שלמה', badge: `חיסכון ${Math.round((1 - p12/(p1*12))*100)}%` },
    ];
}

// initialBanner: the banner add-on ticked on the plan screen ('none' | 'primary' | 'secondary'); the user can still change it here
export default function TranzilaPayment({ business, user, onPaymentComplete, onCancel, initialBanner = 'none' }) {
    const paymentSessionStartRef = React.useRef(null);
    const [monthlyPrice, setMonthlyPrice] = useState(29);
    const [plans, setPlans] = useState(buildPlans(29));
    const [selectedPlan, setSelectedPlan] = useState(buildPlans(29)[3]);
    const [bannerOptions, setBannerOptions] = useState([
        { value: 'none', label: 'ללא באנר', price: 0 },
        { value: 'primary', label: 'באנר ראשי', price: 425 },
        { value: 'secondary', label: 'באנר משני', price: 285 },
    ]);
    const [bannerPrimaryPrice, setBannerPrimaryPrice] = useState(425);
    const [bannerSecondaryPrice, setBannerSecondaryPrice] = useState(285);
    const [selectedBanner, setSelectedBanner] = useState({ value: 'none', label: 'ללא באנר', price: 0 });
    const [showBannerDialog, setShowBannerDialog] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingPrice, setIsLoadingPrice] = useState(true);
    const [error, setError] = useState('');
    const [handshakeData, setHandshakeData] = useState(null);
    const [paymentSuccess, setPaymentSuccess] = useState(false);
    const [showConfirmButton, setShowConfirmButton] = useState(false);
    const formRef = useRef(null);
    const paymentConfirmedRef = useRef(false);
    const pollingRef = useRef(null);

    // חישוב מחיר סופי: מחיר חודשים + באנר, עם קיזוז חודש אחד אם נבחר באנר
    const computeTotalPrice = (plan, banner) => {
        if (banner.value === 'none') return plan.price;
        // הבאנר כולל חודש פרסום — מקזזים חודש מהפרסום הרגיל
        const siteMonthsToCharge = Math.max(0, plan.months - 1);
        const sitePrice = siteMonthsToCharge * monthlyPrice;
        return banner.price + sitePrice;
    };

    const totalPrice = computeTotalPrice(selectedPlan, selectedBanner);

    // polling — כל 4 שניות בדוק אם הגיע תשלום חדש מאז תחילת הסשן
    useEffect(() => {
        if (!handshakeData || paymentSuccess || !business?.id) return;

        pollingRef.current = setInterval(async () => {
            if (paymentConfirmedRef.current) return;
            try {
                const updated = await base44.entities.Business.get(business.id);
                const isNewPayment = updated?.payment_status === 'paid' &&
                    updated?.payment_date &&
                    paymentSessionStartRef.current &&
                    new Date(updated.payment_date) > paymentSessionStartRef.current;
                if (isNewPayment) {
                    paymentConfirmedRef.current = true;
                    clearInterval(pollingRef.current);
                    setPaymentSuccess(true);
                }
            } catch (e) { /* שקט */ }
        }, 4000);

        return () => clearInterval(pollingRef.current);
    }, [handshakeData, paymentSuccess, business?.id]);

    // טוען מחירים דינמיים מהמערכת
    useEffect(() => {
        const loadPrices = async () => {
            try {
                const [premiumSettings, primarySettings, secondarySettings] = await Promise.all([
                    base44.entities.SystemSetting.filter({ key: 'premium_monthly_price' }).catch(() => []),
                    base44.entities.SystemSetting.filter({ key: 'banner_primary_price' }).catch(() => []),
                    base44.entities.SystemSetting.filter({ key: 'banner_secondary_price' }).catch(() => []),
                ]);
                const price = premiumSettings?.[0]?.value ? parseInt(premiumSettings[0].value) : 29;
                const newPlans = buildPlans(price);
                setMonthlyPrice(price);
                setPlans(newPlans);
                setSelectedPlan(newPlans[3]);

                const primary = primarySettings?.[0]?.value ? parseInt(primarySettings[0].value) : 425;
                const secondary = secondarySettings?.[0]?.value ? parseInt(secondarySettings[0].value) : 285;
                setBannerPrimaryPrice(primary);
                setBannerSecondaryPrice(secondary);
                const newBannerOptions = [
                    { value: 'none', label: 'ללא באנר', price: 0 },
                    { value: 'primary', label: 'באנר ראשי', price: primary },
                    { value: 'secondary', label: 'באנר משני', price: secondary },
                ];
                setBannerOptions(newBannerOptions);
                setSelectedBanner(newBannerOptions.find((o) => o.value === initialBanner) || newBannerOptions[0]);
            } catch (e) {
                console.error('Failed to load prices:', e);
            } finally {
                setIsLoadingPrice(false);
            }
        };
        loadPrices();
    }, []);

    // האזנה לאירועי תשלום מ-iframe של טרנזילה
    useEffect(() => {
        const handleMessage = async (event) => {
            if (!event.data) return;

            // התעלם מכל הודעה שלא מטרנזילה
            const origin = event.origin || '';
            const isTranzilaOrigin = origin.includes('tranzila');
            if (!isTranzilaOrigin) return;

            console.log('[Tranzila postMessage]', event.origin, event.data);

            const data = typeof event.data === 'string' ? (() => { try { return JSON.parse(event.data); } catch { return {}; } })() : event.data;

            // זיהוי תשלום מוצלח — חייב להכיל Response=000 וגם ConfirmationCode (או TranzilaTK)
            const hasConfirmation = data.ConfirmationCode || data.confirmationcode || data.TranzilaTK || data.tranzilaTK;
            const isSuccess = (data.Response === '000' || data.Response === '0' || data.Response === 0) && hasConfirmation;

            if (isSuccess) {
                if (paymentConfirmedRef.current || !handshakeData) return;
                paymentConfirmedRef.current = true;
                clearInterval(pollingRef.current);
                await onPaymentComplete({ months: handshakeData.months, price: handshakeData.price, bannerType: handshakeData.bannerType, bannerPrice: handshakeData.bannerPrice });
                setPaymentSuccess(true);
                return;
            }

            // הודעת Tranzila שאינה אישור תשלום — לא עושים כלום, הפולינג ידאג לזה
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [handshakeData]);

    const handlePaymentConfirmed = async (months, price) => {
        // המיילים נשלחים ע"י backend (tranzilaNotify webhook) — אין צורך לשלוח מכאן
        console.log('[TranzilaPayment] payment confirmed, emails handled by backend webhook');
    };

    const initPayment = async (plan, banner) => {
        setIsLoading(true);
        setError('');
        setHandshakeData(null);
        paymentSessionStartRef.current = new Date();
        const total = computeTotalPrice(plan, banner);

        try {
            const result = await tranzilaCreateHandshake({ sum: total });
            if (!result?.data?.thtk) {
                throw new Error(result?.data?.error || 'שגיאה ביצירת טוקן תשלום');
            }
            setHandshakeData({ ...result.data, months: plan.months, price: total, bannerType: banner.value, bannerPrice: banner.value !== 'none' ? banner.price : 0 });
        } catch (err) {
            setError('שגיאה בחיבור למערכת התשלומים. אנא נסה שוב.');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (handshakeData && formRef.current) {
            setShowConfirmButton(false);
            setTimeout(() => {
                if (formRef.current) formRef.current.submit();
            }, 100);
        }
    }, [handshakeData]);

    const businessName = business?.name || '';
    const userEmail = user?.email || '';
    const userPhone = business?.phone_numbers?.[0]?.number || '';

    if (isLoadingPrice) {
        return <div className="flex justify-center items-center py-16"><Loader2 className="animate-spin w-8 h-8 text-[#11457a]" /></div>;
    }

    // reset handshake when plan/banner changes
    const handlePlanChange = (plan) => { setSelectedPlan(plan); setHandshakeData(null); };
    const handleBannerChange = (banner) => { setSelectedBanner(banner); setHandshakeData(null); };

    // what the total is made of (same arithmetic as computeTotalPrice)
    const siteMonths = selectedBanner.value === 'none' ? selectedPlan.months : Math.max(0, selectedPlan.months - 1);
    const sitePrice = selectedBanner.value === 'none' ? selectedPlan.price : siteMonths * monthlyPrice;
    const monthsText = (n) => (n === 1 ? 'חודש אחד' : `${n} חודשים`);

    // הצגת מסך הצלחה
    if (paymentSuccess) {
        return (
            <div className="mx-auto flex max-w-md flex-col items-center py-6 text-center" dir="rtl">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#4fbf26] text-white"><Check className="h-8 w-8" strokeWidth={3} /></span>
                <h2 className="mt-5 text-[26px] font-black text-[#11457a]">התשלום עבר בהצלחה!</h2>
                <div className="mt-6 w-full rounded-[18px] bg-[#f4f7fb] p-5 text-right">
                    <h3 className="mb-3 text-[15px] font-black text-[#11457a]">פרטי הרכישה</h3>
                    <div className="space-y-2 text-[14.5px]">
                        <div className="flex justify-between"><span className="text-[#5b7593]">מסלול</span><span className="font-bold text-[#11457a]">{selectedPlan.label}</span></div>
                        {selectedBanner.value !== 'none' && <div className="flex justify-between"><span className="text-[#5b7593]">באנר</span><span className="font-bold text-[#11457a]">{selectedBanner.label}</span></div>}
                        <div className="flex justify-between"><span className="text-[#5b7593]">סכום</span><span className="font-black text-[#11457a]">{handshakeData?.price ?? totalPrice} ₪</span></div>
                        <div className="flex justify-between"><span className="text-[#5b7593]">תקופת פרסום</span><span className="font-bold text-[#11457a]">{selectedPlan.months} {selectedPlan.months === 1 ? 'חודש' : 'חודשים'}</span></div>
                    </div>
                </div>
                <div className="ds-notice mt-3 w-full p-4 text-right">
                    <p className="text-sm font-bold">העסק שלך ממתין לאישור המנהל</p>
                    <p className="mt-1 text-xs">לאחר האישור העסק יופיע באתר אוטומטית. נשלח לך מייל אישור.</p>
                </div>
                <div className="mt-3 w-full rounded-[18px] border border-[rgba(17,69,122,0.12)] p-4 text-right">
                    <div className="mb-2 flex items-center gap-2">
                        <Mail className="h-4 w-4 text-[#11457a]" />
                        <span className="text-sm font-bold text-[#11457a]">הגדל את החשיפה שלך!</span>
                    </div>
                    <ul className="space-y-1 text-xs text-[#5b7593]">
                        <li>• שלח מיילים לבקשת המלצות מלקוחות</li>
                        <li>• שלח מיילים פרסומיים לחברים ומכרים</li>
                        <li>• כל שליחה מקדמת את העסק בדירוג למשך חודש!</li>
                    </ul>
                </div>
                <p className="mt-5 text-sm text-[#5b7593]">מייל אישור נשלח אליך לכתובת <strong className="text-[#11457a]">{userEmail}</strong></p>
            </div>
        );
    }

    const optionCls = (on) => `relative flex flex-col items-center justify-center rounded-[14px] border px-3 py-3.5 text-center transition-[border-color,box-shadow,background-color] duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fbc403] ${
        on ? 'border-[#11457a] bg-[#f5f8fc] shadow-[inset_0_0_0_1px_#11457a]' : 'border-[rgba(17,69,122,0.12)] bg-white hover:border-[rgba(17,69,122,0.35)]'}`;
    const OnMark = () => (
        <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[#11457a] text-white"><Check className="h-2.5 w-2.5" strokeWidth={4} /></span>
    );
    const StepTitle = ({ n, children, extra }) => (
        <div className="mb-3 flex flex-wrap items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#fbc403] text-[12px] font-bold text-[#11457a]">{n}</span>
            <h3 className="text-[15.5px] font-bold text-[#11457a]">{children}</h3>
            {extra}
        </div>
    );

    return (
        <div dir="rtl">
            <BannerExplainDialog open={showBannerDialog} onClose={() => setShowBannerDialog(false)} bannerPrimaryPrice={bannerPrimaryPrice} bannerSecondaryPrice={bannerSecondaryPrice} />

            {!handshakeData && (
                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                    {/* choices */}
                    <div className="flex flex-col gap-6">
                        <section>
                            <StepTitle n="1">תקופת פרסום</StepTitle>
                            <div className="grid grid-cols-2 gap-3 md:grid-cols-4" role="radiogroup" aria-label="תקופת פרסום">
                                {plans.map(plan => {
                                    const on = selectedPlan.months === plan.months;
                                    return (
                                        <button key={plan.months} type="button" role="radio" aria-checked={on} onClick={() => handlePlanChange(plan)} className={optionCls(on)}>
                                            {on && <OnMark />}
                                            <span className="text-[13px] text-[#5b7593]">{plan.label}</span>
                                            <span className="mt-1.5 text-[24px] font-extrabold leading-none tracking-tight text-[#11457a]">{plan.price}₪</span>
                                            {plan.months > 1 && (
                                                <span className={`mt-1.5 text-[12px] ${plan.months === 12 ? 'font-semibold text-[#2f7d14]' : 'text-[#7d93ab]'}`}>{plan.months === 12 ? 'רק ב ' : ''}{Math.round(plan.price / plan.months)}₪/חודש</span>
                                            )}
                                            {plan.badge && (
                                                <span className="mt-1 text-[11.5px] font-semibold text-[#2f7d14]">{plan.badge}</span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </section>

                        <section>
                            <StepTitle n="2" extra={
                                <>
                                    <span className="text-[14px] text-[#5b7593]">(אופציונלי)</span>
                                    <button type="button" onClick={() => setShowBannerDialog(true)} className="inline-flex items-center gap-1 text-[13px] font-bold text-[#11457a] underline underline-offset-2">
                                        <HelpCircle className="h-4 w-4" /> מה זה?
                                    </button>
                                </>
                            }>פרסום בבאנר</StepTitle>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="פרסום בבאנר">
                                {bannerOptions.map(banner => {
                                    const on = selectedBanner.value === banner.value;
                                    return (
                                        <button key={banner.value} type="button" role="radio" aria-checked={on} onClick={() => handleBannerChange(banner)} className={optionCls(on)}>
                                            {on && <OnMark />}
                                            <span className="text-[13px] text-[#5b7593]">{banner.label}</span>
                                            {banner.price > 0 ? (
                                                <>
                                                    <span className="mt-1.5 text-[21px] font-extrabold leading-none tracking-tight text-[#11457a]">{banner.price} ₪</span>
                                                    <span className="mt-1.5 text-[12px] text-[#7d93ab]">לחודש אחד בלבד</span>
                                                </>
                                            ) : (
                                                <span className="mt-1.5 text-[15px] font-semibold text-[#11457a]">ללא תוספת</span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                            {selectedBanner.value !== 'none' && (
                                <div className="ds-notice mt-3 px-3.5 py-2.5 text-[12.5px] leading-relaxed">
                                    הפרסום בבאנר הוא לחודש אחד בלבד. מחיר הבאנר כולל חודש פרסום באתר — לכן חודש אחד מתוך תקופת הפרסום שבחרת מקוזז.
                                </div>
                            )}
                        </section>
                    </div>

                    {/* order summary + pay */}
                    <aside className="rounded-[18px] bg-[#11457a] p-5 text-white shadow-[0_12px_32px_rgba(17,69,122,0.22)] lg:sticky lg:top-0">
                        <h3 className="text-[12.5px] font-semibold tracking-wide text-white/60">סיכום הזמנה</h3>
                        <div className="mt-3 space-y-2 text-[13.5px]">
                            <div className="flex items-baseline justify-between gap-3">
                                <span className="text-white/75">פרסום באתר · {monthsText(siteMonths)}</span>
                                <span className="font-semibold tabular-nums">{sitePrice} ₪</span>
                            </div>
                            {selectedBanner.value !== 'none' && (
                                <div className="flex items-baseline justify-between gap-3">
                                    <span className="text-white/75">{selectedBanner.label} · חודש אחד</span>
                                    <span className="font-semibold tabular-nums">{selectedBanner.price} ₪</span>
                                </div>
                            )}
                        </div>
                        <div className="my-4 h-px bg-white/10" />
                        <div className="flex items-end justify-between gap-3">
                            <span className="pb-0.5 text-[14px] font-semibold">סה"כ לתשלום</span>
                            <span className="text-[32px] font-extrabold leading-none tracking-tight text-[#fbc403] tabular-nums">{totalPrice} ₪</span>
                        </div>
                        <p className="mt-2 text-[12px] leading-snug text-white/60">{selectedPlan.months} חודשי פרסום. לאחר אישור המנהל, העסק יוצג לתקופה הנ"ל</p>

                        {error && (
                            <div className="mt-4 flex items-start gap-2 rounded-[12px] bg-[#fdecec] p-3 text-[13px] text-[#c0392b]">
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                {error}
                            </div>
                        )}

                        <button type="button" onClick={() => initPayment(selectedPlan, selectedBanner)} disabled={isLoading}
                            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#fbc403] text-[15.5px] font-bold text-[#11457a] transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(251,196,3,0.35)] disabled:opacity-70">
                            {isLoading
                                ? <><Loader2 className="h-4 w-4 animate-spin" />טוען טופס תשלום...</>
                                : <><Lock className="h-4 w-4" />מעבר לתשלום — {totalPrice} ₪</>}
                        </button>
                        <button type="button" onClick={onCancel} className="mt-1.5 w-full py-2 text-[13px] text-white/60 hover:text-white">ביטול</button>
                        <p className="mt-1 flex items-start gap-1.5 text-[11px] leading-snug text-white/50">
                            <ShieldCheck className="mt-[1px] h-3.5 w-3.5 shrink-0" />
                            התשלום מאובטח ומעובד ע"י טרנזילה — פרטי הכרטיס אינם עוברים דרך האתר שלנו
                        </p>
                    </aside>
                </div>
            )}

            {/* Hidden Tranzila Form */}
            {handshakeData && (
                <form
                    ref={formRef}
                    action={`https://direct.tranzila.com/${handshakeData.supplier}/iframenew.php`}
                    target="tranzila-frame"
                    method="POST"
                    autoComplete="off"
                    style={{ display: 'none' }}
                >
                    <input type="hidden" name="sum" value={handshakeData.price} />
                    <input type="hidden" name="currency" value="1" />
                    <input type="hidden" name="new_process" value="1" />
                    <input type="hidden" name="thtk" value={handshakeData.thtk} />
                    <input type="hidden" name="cred_type" value="1" />
                    <input type="hidden" name="tranmode" value="A" />
                    <input type="hidden" name="lang" value="il" />
                    <input type="hidden" name="buttonLabel" value="לתשלום" />
                    <input type="hidden" name="nologo" value="0" />
                    <input type="hidden" name="pdesc" value={`פרסום עסק - ${businessName} - ${selectedPlan.months} חודשים`} />
                    <input type="hidden" name="email" value={userEmail} />
                    <input type="hidden" name="phone" value={userPhone} />
                    <input type="hidden" name="company" value={businessName} />
                    <input type="hidden" name="trBgColor" value="f8f9fa" />
                    <input type="hidden" name="trButtonColor" value="7c3aed" />
                    <input type="hidden" name="bit_pay" value="1" />
                    <input type="hidden" name="accessibility" value="2" />
                    <input type="hidden" name="notify_url" value={`${window.location.origin}/api/functions/tranzilaNotify`} />
                    <input type="hidden" name="cfield1" value={business?.id || ''} />
                    <input type="hidden" name="cfield2" value={String(selectedPlan.months)} />
                    <input type="hidden" name="cfield3" value={business?.owner_email || user?.email || ''} />
                </form>
            )}

            {/* Tranzila iFrame */}
            {handshakeData && (
                <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-[#11457a] px-5 py-3.5 text-white">
                        <span className="text-[14.5px] text-white/85">
                            {selectedPlan.label}{selectedBanner.value !== 'none' ? ` + ${selectedBanner.label}` : ''}
                        </span>
                        <span className="text-[20px] font-black text-[#fbc403]">{handshakeData.price} ₪</span>
                    </div>
                    <div className="overflow-hidden rounded-[18px] border border-[rgba(17,69,122,0.14)] bg-white">
                        <div className="flex items-center gap-2 border-b border-[rgba(17,69,122,0.1)] bg-[#f4f7fb] px-4 py-3 text-[#11457a]">
                            <Lock className="h-4 w-4" />
                            <span className="text-sm font-bold">תשלום מאובטח — {handshakeData.price} ₪</span>
                            <span className="mr-auto text-xs text-[#5b7593]">PCI-DSS</span>
                        </div>
                        <iframe
                            name="tranzila-frame"
                            id="tranzila-frame"
                            allowPaymentRequest={true}
                            allow="payment"
                            style={{ width: '100%', height: '520px', border: 'none' }}
                            title="טופס תשלום מאובטח"
                            onLoad={() => setShowConfirmButton(false)}
                        />
                    </div>

                    {/* כפתור אישור ידני — מוצג רק לאחר קבלת postMessage מטרנזילה (הצלחה/שינוי מסך) */}
                    {!paymentSuccess && showConfirmButton && (
                        <div className="rounded-[18px] border-2 border-[#4fbf26] bg-[#e8f6e1] p-5 text-center">
                            <p className="mb-3 flex items-center justify-center gap-2 text-sm font-bold text-[#2f7d14]">
                                <CheckCircle className="h-5 w-5" />
                                התשלום הושלם! לחץ להמשך
                            </p>
                            <button
                                type="button"
                                onClick={async () => {
                                    if (paymentConfirmedRef.current) return;
                                    paymentConfirmedRef.current = true;
                                    clearInterval(pollingRef.current);
                                    await onPaymentComplete({ months: handshakeData.months, price: handshakeData.price, bannerType: handshakeData.bannerType, bannerPrice: handshakeData.bannerPrice });
                                    setPaymentSuccess(true);
                                    await handlePaymentConfirmed(handshakeData.months, handshakeData.price);
                                }}
                                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#4fbf26] px-8 font-bold text-white hover:bg-[#45a821]"
                            >
                                <CheckCircle className="h-5 w-5" />
                                המשך לשלב הבא
                            </button>
                        </div>
                    )}

                    <div className="flex items-center gap-3">
                        <button type="button" onClick={() => { setHandshakeData(null); initPayment(selectedPlan, selectedBanner); }}
                            className="inline-flex h-10 items-center rounded-full border border-[rgba(17,69,122,0.2)] px-4 text-sm font-bold text-[#11457a] hover:border-[#11457a]">
                            טען מחדש את הטופס
                        </button>
                        <button type="button" onClick={onCancel} className="text-sm font-bold text-[#5b7593] hover:text-[#11457a]">ביטול</button>
                    </div>
                </div>
            )}
        </div>
    );
}
