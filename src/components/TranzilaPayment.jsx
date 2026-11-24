import React, { useState, useEffect, useRef } from 'react';
import { tranzilaCreateHandshake } from '@/functions/tranzilaCreateHandshake';
import { Loader2, CreditCard, AlertCircle, CheckCircle, Mail, HelpCircle, X as XIcon } from 'lucide-react';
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
        return <div className="flex justify-center items-center py-16"><Loader2 className="animate-spin w-8 h-8 text-purple-500" /></div>;
    }

    // reset handshake when plan/banner changes
    const handlePlanChange = (plan) => { setSelectedPlan(plan); setHandshakeData(null); };
    const handleBannerChange = (banner) => { setSelectedBanner(banner); setHandshakeData(null); };

    // הצגת מסך הצלחה
    if (paymentSuccess) {
        return (
            <div className="text-center py-8 space-y-6" dir="rtl">
                <div className="bg-green-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto">
                    <CheckCircle className="w-12 h-12 text-green-600" />
                </div>
                <h2 className="text-2xl font-black text-slate-900">התשלום עבר בהצלחה! 🎉</h2>
                <div className="bg-purple-50 border-2 border-purple-200 rounded-2xl p-6 max-w-sm mx-auto text-right">
                    <h3 className="font-bold text-purple-900 mb-3 text-lg">פרטי הרכישה</h3>
                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between"><span className="text-slate-500">מסלול:</span><span className="font-bold">{selectedPlan.label}</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">סכום:</span><span className="font-bold text-purple-700 text-lg">{selectedPlan.price} ₪</span></div>
                        <div className="flex justify-between"><span className="text-slate-500">תקופת פרסום:</span><span className="font-bold">{selectedPlan.months} {selectedPlan.months === 1 ? 'חודש' : 'חודשים'}</span></div>
                    </div>
                </div>
                <div className="ds-notice p-4 text-right max-w-sm mx-auto">
                    <p className="text-yellow-800 font-semibold text-sm">⏳ העסק שלך ממתין לאישור המנהל</p>
                    <p className="text-yellow-700 text-xs mt-1">לאחר האישור העסק יופיע באתר אוטומטית. נשלח לך מייל אישור.</p>
                </div>
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-right max-w-sm mx-auto">
                    <div className="flex items-center gap-2 mb-2">
                        <Mail className="w-4 h-4 text-green-600" />
                        <span className="font-bold text-green-900 text-sm">הגדל את החשיפה שלך!</span>
                    </div>
                    <ul className="text-green-800 text-xs space-y-1">
                        <li>• שלח מיילים לבקשת המלצות מלקוחות</li>
                        <li>• שלח מיילים פרסומיים לחברים ומכרים</li>
                        <li>• כל שליחה מקדמת את העסק בדירוג למשך חודש!</li>
                    </ul>
                </div>
                <p className="text-sm text-slate-500">מייל אישור נשלח אליך לכתובת <strong>{userEmail}</strong></p>
            </div>
        );
    }

    return (
        <div className="space-y-6" dir="rtl">
            <BannerExplainDialog open={showBannerDialog} onClose={() => setShowBannerDialog(false)} bannerPrimaryPrice={bannerPrimaryPrice} bannerSecondaryPrice={bannerSecondaryPrice} />
            <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4">בחר תקופת פרסום:</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {plans.map(plan => (
                        <button
                            key={plan.months}
                            onClick={() => handlePlanChange(plan)}
                            className={`relative p-4 rounded-xl border-2 text-center transition-all ${
                                selectedPlan.months === plan.months
                                    ? 'border-purple-500 bg-purple-50 shadow-md'
                                    : 'border-slate-200 bg-white hover:border-purple-200'
                            }`}
                        >
                            {plan.badge && (
                                <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                                    {plan.badge}
                                </span>
                            )}
                            <div className="font-bold text-slate-900 text-sm">{plan.label}</div>
                            <div className="text-2xl font-black text-purple-700 mt-1">{plan.price}₪</div>
                            {plan.months > 1 && (
                                <div className={`mt-0.5 ${plan.months === 12 ? 'font-bold text-green-600 text-sm' : 'text-xs text-slate-400'}`}>{plan.months === 12 ? 'רק ב ' : ''}{Math.round(plan.price / plan.months)}₪/חודש</div>
                            )}
                        </button>
                    ))}
                </div>
            </div>

            {/* בחירת באנר */}
            <div>
                <div className="flex items-center gap-2 mb-3">
                    <h3 className="text-lg font-bold text-slate-900">בחר פרסום בבאנר (אופציונלי):</h3>
                    <button onClick={() => setShowBannerDialog(true)} className="flex items-center gap-1 text-xs text-purple-600 hover:text-purple-800 underline">
                        <HelpCircle className="w-4 h-4" /> מה זה?
                    </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {bannerOptions.map(banner => (
                        <button
                            key={banner.value}
                            onClick={() => handleBannerChange(banner)}
                            className={`relative p-3 rounded-xl border-2 text-center transition-all ${
                                selectedBanner.value === banner.value
                                    ? 'border-purple-500 bg-purple-50 shadow-md'
                                    : 'border-slate-200 bg-white hover:border-purple-200'
                            }`}
                        >
                            <div className="font-bold text-slate-900 text-sm">{banner.label}</div>
                            {banner.price > 0 ? (
                                <>
                                    <div className="text-xl font-black text-purple-700 mt-1">{banner.price} ₪</div>
                                    <div className="text-[10px] text-orange-600 font-semibold mt-0.5">⚠️ לחודש אחד בלבד</div>
                                </>
                            ) : (
                                <div className="text-sm text-slate-400 mt-1">ללא תוספת</div>
                            )}
                        </button>
                    ))}
                </div>
                {selectedBanner.value !== 'none' && (
                    <div className="ds-notice mt-2 p-3 text-sm">
                        ⚠️ הפרסום בבאנר הוא לחודש אחד בלבד. מחיר הבאנר כולל חודש פרסום באתר — לכן חודש אחד מתוך תקופת הפרסום שבחרת מקוזז.
                    </div>
                )}
            </div>

            {/* סיכום מחיר */}
            <div className="bg-purple-50 border border-purple-100 rounded-xl p-4">
                <div className="flex items-center justify-between">
                    <span className="font-bold text-purple-900 text-lg">סה"כ לתשלום — {totalPrice} ₪</span>
                    <span className="text-sm text-purple-600">{selectedPlan.months} חודשי פרסום</span>
                </div>
                {selectedBanner.value !== 'none' && (
                    <div className="mt-1 text-xs text-purple-700 space-y-0.5">
                        <div>פרסום באתר ({Math.max(0, selectedPlan.months - 1)} חודשים): {Math.max(0, selectedPlan.months - 1) * monthlyPrice} ₪</div>
                        <div>{selectedBanner.label}: {selectedBanner.price} ₪</div>
                    </div>
                )}
                <p className="text-xs text-purple-700 mt-1">לאחר אישור המנהל, העסק יוצג לתקופה הנ"ל</p>
            </div>

            {error && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    {error}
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
                <div className="border-2 border-purple-200 rounded-2xl overflow-hidden bg-white">
                    <div className="bg-purple-50 px-4 py-3 border-b border-purple-100">
                        <div className="flex items-center gap-2 text-purple-800">
                            <CreditCard className="w-4 h-4" />
                            <span className="font-bold text-sm">תשלום מאובטח — {selectedPlan.price} ₪</span>
                            <span className="mr-auto text-xs text-purple-500">🔒 PCI-DSS</span>
                        </div>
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
            )}

            {/* כפתור אישור ידני — מוצג רק לאחר קבלת postMessage מטרנזילה (הצלחה/שינוי מסך) */}
            {handshakeData && !paymentSuccess && showConfirmButton && (
                <div className="bg-green-50 border-2 border-green-400 rounded-2xl p-5 text-center" dir="rtl">
                    <div className="flex items-center justify-center gap-2 mb-2">
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        <p className="text-green-900 font-bold text-sm">התשלום הושלם! לחץ להמשך</p>
                    </div>
                    <Button
                        onClick={async () => {
                            if (paymentConfirmedRef.current) return;
                            paymentConfirmedRef.current = true;
                            clearInterval(pollingRef.current);
                            await onPaymentComplete({ months: handshakeData.months, price: handshakeData.price, bannerType: handshakeData.bannerType, bannerPrice: handshakeData.bannerPrice });
                            setPaymentSuccess(true);
                            await handlePaymentConfirmed(handshakeData.months, handshakeData.price);
                        }}
                        className="bg-green-600 hover:bg-green-700 text-white font-bold px-8 h-11 rounded-xl"
                    >
                        <CheckCircle className="w-5 h-5 ml-2" />
                        המשך לשלב הבא
                    </Button>
                </div>
            )}

            <div className="flex gap-3">
                {!handshakeData ? (
                    <Button
                        onClick={() => initPayment(selectedPlan, selectedBanner)}
                        disabled={isLoading}
                        className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold h-12 rounded-xl text-base"
                    >
                        {isLoading ? (
                            <><Loader2 className="animate-spin ml-2 w-5 h-5" />טוען טופס תשלום...</>
                        ) : (
                            <><CreditCard className="w-5 h-5 ml-2" />מעבר לתשלום — {totalPrice} ₪</>
                        )}
                    </Button>
                ) : (
                    <Button
                        onClick={() => { setHandshakeData(null); initPayment(selectedPlan, selectedBanner); }}
                        variant="outline"
                        className="text-sm"
                    >
                        טען מחדש את הטופס
                    </Button>
                )}
                <Button variant="ghost" onClick={onCancel} className="text-slate-500">
                    ביטול
                </Button>
            </div>

            {!handshakeData && (
                <p className="text-center text-xs text-slate-400">
                    התשלום מאובטח ומעובד ע"י טרנזילה — פרטי הכרטיס אינם עוברים דרך האתר שלנו
                </p>
            )}
        </div>
    );
}