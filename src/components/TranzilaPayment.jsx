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
    const formRef = useRef(null);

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
            setTimeout(() => {
                if (formRef.current) formRef.current.submit();
            }, 100);
        }
    }, [handshakeData]);

    const businessName = business?.name || '';
    const userEmail = user?.email || '';
    const userPhone = business?.phone_numbers?.[0]?.number || '';

    return (
        <div className="space-y-6" dir="rtl">
            <div>
                <h3 className="text-lg font-bold text-slate-900 mb-4">בחר תקופת פרסום:</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {PLANS.map(plan => (
                        <button
                            key={plan.months}
                            onClick={() => setSelectedPlan(plan)}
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
                    />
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