import React, { useState, useEffect, useRef } from 'react';
import { tranzilaCreateHandshake } from '@/functions/tranzilaCreateHandshake';
import { Loader2, CreditCard, AlertCircle, CheckCircle, Mail, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';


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

export default function TranzilaPayment({ business, user, onPaymentComplete, onCancel }) {
    const [monthlyPrice, setMonthlyPrice] = useState(29);
    const [plans, setPlans] = useState(buildPlans(29));
    const [selectedPlan, setSelectedPlan] = useState(buildPlans(29)[0]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingPrice, setIsLoadingPrice] = useState(true);
    const [error, setError] = useState('');
    const [handshakeData, setHandshakeData] = useState(null);
    const [paymentSuccess, setPaymentSuccess] = useState(false);
    const [showConfirmButton, setShowConfirmButton] = useState(false);
    const formRef = useRef(null);
    const paymentConfirmedRef = useRef(false);
    const pollingRef = useRef(null);

    // polling — כל 4 שניות בדוק אם ה-DB מוצג paid (עדכן ע"י ה-wizard לאחר לחיצת כפתור, או ע"י postMessage)
    useEffect(() => {
        if (!handshakeData || paymentSuccess || !business?.id) return;

        pollingRef.current = setInterval(async () => {
            if (paymentConfirmedRef.current) return;
            try {
                const updated = await base44.entities.Business.get(business.id);
                if (updated?.payment_status === 'paid') {
                    paymentConfirmedRef.current = true;
                    clearInterval(pollingRef.current);
                    setPaymentSuccess(true);
                    await handlePaymentConfirmed(updated.payment_months, updated.payment_amount);
                }
            } catch (e) { /* שקט */ }
        }, 4000);

        return () => clearInterval(pollingRef.current);
    }, [handshakeData, paymentSuccess, business?.id]);

    // טוען מחיר דינמי מהמערכת
    useEffect(() => {
        const loadPrice = async () => {
            try {
                const settings = await base44.entities.SystemSetting.filter({ key: 'premium_monthly_price' });
                const price = settings?.[0]?.value ? parseInt(settings[0].value) : 29;
                const newPlans = buildPlans(price);
                setMonthlyPrice(price);
                setPlans(newPlans);
                setSelectedPlan(newPlans[0]);
            } catch (e) {
                console.error('Failed to load price:', e);
            } finally {
                setIsLoadingPrice(false);
            }
        };
        loadPrice();
    }, []);

    // האזנה לאירועי תשלום מ-iframe של טרנזילה
    useEffect(() => {
        const handleMessage = async (event) => {
            // לוג לכל הודעה לצורך דיבאג
            console.log('[Tranzila postMessage]', event.origin, event.data);
            if (!event.data) return;

            const data = typeof event.data === 'string' ? (() => { try { return JSON.parse(event.data); } catch { return {}; } })() : event.data;

            // בדיקת הצלחה — Response=000 הוא הפורמט הרשמי של טרנזילה
            const isSuccess = data.Response === '000' || data.Response === 0 ||
                data.success === true || data.tranmode === 'A' ||
                data.status === 'success' || data.approved === true;

            if (isSuccess) {
                // תשלום הצליח — עדכן DB אוטומטית
                if (paymentConfirmedRef.current || !handshakeData) return;
                paymentConfirmedRef.current = true;
                clearInterval(pollingRef.current);
                await onPaymentComplete({ months: handshakeData.months, price: handshakeData.price });
                setPaymentSuccess(true);
                await handlePaymentConfirmed(handshakeData.months, handshakeData.price);
                return;
            }

            // כל הודעה אחרת מטרנזילה (שינוי גודל, שינוי מסך וכו') — הצג כפתור אישור
            if (event.origin && (event.origin.includes('tranzila') || event.origin.includes('direct.tranzila'))) {
                setShowConfirmButton(true);
            }
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [handshakeData]);

    const handlePaymentConfirmed = async (months, price) => {
        const dashboardUrl = `${window.location.origin}/Dashboard`;
        const businessName = business?.name || '';
        const ownerEmail = user?.email || business?.owner_email || business?.created_by || '';
        const expiryDate = new Date();
        expiryDate.setMonth(expiryDate.getMonth() + months);
        const expiryStr = expiryDate.toLocaleDateString('he-IL', { year: 'numeric', month: 'long', day: 'numeric' });

        // מייל לבעל העסק
        try {
            await sendEmailViaResend({
                to: ownerEmail,
                subject: `✅ התשלום התקבל! העסק "${businessName}" ממתין לאישור`,
                html: `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.7; max-width: 600px; margin: 0 auto; color: #1e293b;">
                    <div style="background: linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%); border-radius: 16px; padding: 32px; color: white; margin-bottom: 28px; text-align: center;">
                        <h1 style="margin: 0 0 8px 0; font-size: 28px;">✅ התשלום התקבל בהצלחה!</h1>
                        <p style="margin: 0; opacity: 0.85; font-size: 16px;">ברוכים הבאים למסלול הפרמיום של פרסום המונים</p>
                    </div>

                    <div style="background: #f5f3ff; border: 2px solid #7c3aed; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
                        <h2 style="color: #5b21b6; margin-top: 0; font-size: 18px;">📋 פרטי הרכישה שלך</h2>
                        <table style="width: 100%; font-size: 15px; line-height: 2;">
                            <tr><td style="color: #64748b; width: 45%;">שם העסק:</td><td><strong>${businessName}</strong></td></tr>
                            <tr><td style="color: #64748b;">מסלול:</td><td><strong>פרמיום — ${months} ${months === 1 ? 'חודש' : 'חודשים'}</strong></td></tr>
                            <tr><td style="color: #64748b;">סכום ששולם:</td><td><strong style="color: #7c3aed; font-size: 18px;">${price} ₪</strong></td></tr>
                            <tr><td style="color: #64748b;">תוקף הפרסום:</td><td><strong>עד ${expiryStr}</strong></td></tr>
                        </table>
                    </div>

                    <div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 18px; margin-bottom: 24px;">
                        <h3 style="color: #92400e; margin-top: 0; font-size: 16px;">⏳ הצעד הבא — אישור מנהל</h3>
                        <p style="color: #78350f; margin: 0; font-size: 14px;">העסק שלך ממתין לאישור צוות פרסום המונים. לאחר האישור (בד"כ תוך מספר שעות), העסק יופיע באתר אוטומטית.</p>
                    </div>

                    <div style="background: #f0fdf4; border: 2px solid #10b981; border-radius: 12px; padding: 18px; margin-bottom: 24px;">
                        <h3 style="color: #065f46; margin-top: 0; font-size: 16px;">💡 כיצד להגדיל עוד יותר את החשיפה שלך?</h3>
                        <ul style="color: #047857; font-size: 14px; line-height: 2.2; margin: 0; padding-right: 20px;">
                            <li><strong>שלח מיילים לבקשת המלצות</strong> — המלצות מלקוחות מגדילות את האמינות ומקדמות את הדירוג שלך</li>
                            <li><strong>שלח מיילים פרסומיים</strong> — כל שליחה מקדמת את העסק למקום גבוה יותר בתוצאות</li>
                            <li>כל 7 מיילים שתשלח = חודש פרסום נוסף שנחסך לך!</li>
                        </ul>
                    </div>

                    <div style="text-align: center; margin: 28px 0;">
                        <a href="${dashboardUrl}" style="background: #7c3aed; color: white; padding: 14px 32px; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 16px; display: inline-block;">
                            כנס ללוח הבקרה שלך ›
                        </a>
                    </div>
                    <p style="font-size: 13px; color: #94a3b8; text-align: center;">תודה שבחרת פרסום המונים — אנחנו כאן בשבילך!<br>לשאלות: <a href="mailto:info@pirsum-hamonim.com" style="color: #7c3aed;">info@pirsum-hamonim.com</a></p>
                </div>`,
                from_name: 'צוות פרסום המונים'
            });
        } catch (e) { console.error('Failed to send confirmation email:', e); }

        // מייל למנהל
        try {
            await base44.integrations.Core.SendEmail({
                to: 'g504155003@gmail.com',
                subject: `💳 תשלום חדש — עסק ממתין לאישור: ${businessName}`,
                body: `<div dir="rtl">
                    <h3>💳 עסק שילם ומחכה לאישורך</h3>
                    <p><strong>עסק:</strong> ${businessName}</p>
                    <p><strong>מסלול:</strong> פרמיום — ${months} חודשים</p>
                    <p><strong>סכום:</strong> ${price} ₪</p>
                    <p><strong>בעל עסק:</strong> ${ownerEmail}</p>
                    <p style="color: #f59e0b; font-weight: bold;">⚠️ אנא אשר את העסק בלוח הניהול!</p>
                </div>`
            });
        } catch (e) { console.error('Failed to send admin email:', e); }

        // DB כבר עודכן ע"י ה-wizard לפני קריאה לפונקציה זו
    };

    const initPayment = async (plan) => {
        setIsLoading(true);
        setError('');
        setHandshakeData(null);

        try {
            const result = await tranzilaCreateHandshake({ sum: plan.price });
            if (!result?.data?.thtk) {
                throw new Error(result?.data?.error || 'שגיאה ביצירת טוקן תשלום');
            }
            setHandshakeData({ ...result.data, months: plan.months, price: plan.price });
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
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-right max-w-sm mx-auto">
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
                        <li>• כל 7 מיילים = חודש פרסום נוסף!</li>
                    </ul>
                </div>
                <p className="text-sm text-slate-500">מייל אישור נשלח אליך לכתובת <strong>{userEmail}</strong></p>
            </div>
        );
    }

    return (
        <div className="space-y-6" dir="rtl">
            <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4">בחר תקופת פרסום:</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {plans.map(plan => (
                        <button
                            key={plan.months}
                            onClick={() => { setSelectedPlan(plan); setHandshakeData(null); }}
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
                                <div className="text-xs text-slate-400 mt-0.5">{Math.round(plan.price / plan.months)}₪/חודש</div>
                            )}
                        </button>
                    ))}
                </div>
            </div>

            <div className="bg-purple-50 border border-purple-100 rounded-xl p-4">
                <div className="flex items-center justify-between">
                    <span className="font-bold text-purple-900 text-lg">{selectedPlan.label} — {selectedPlan.price} ₪</span>
                    <span className="text-sm text-purple-600">{selectedPlan.months} חודשי פרסום</span>
                </div>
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
                            await onPaymentComplete({ months: handshakeData.months, price: handshakeData.price });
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
                        onClick={() => initPayment(selectedPlan)}
                        disabled={isLoading}
                        className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold h-12 rounded-xl text-base"
                    >
                        {isLoading ? (
                            <><Loader2 className="animate-spin ml-2 w-5 h-5" />טוען טופס תשלום...</>
                        ) : (
                            <><CreditCard className="w-5 h-5 ml-2" />מעבר לתשלום — {selectedPlan.price} ₪</>
                        )}
                    </Button>
                ) : (
                    <Button
                        onClick={() => { setHandshakeData(null); initPayment(selectedPlan); }}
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