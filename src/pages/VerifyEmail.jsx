import React, { useEffect, useState } from 'react';
import { verifyEmailToken } from '@/functions/verifyEmailToken';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { createPageUrl } from '@/utils';

export default function VerifyEmail() {
    const [status, setStatus] = useState('loading'); // loading | success | error | expired

    // יעד אחרי הצלחה: פותח את אשף הטיוטה ישירות בשלב 2 (בחירת מסלול)
    const continueUrl = `${createPageUrl("Dashboard")}?action=continue-draft&step=2`;

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const token = params.get('token');
        const businessId = params.get('businessId');

        if (!token || !businessId) {
            setStatus('error');
            return;
        }

        verifyEmailToken({ token, businessId })
            .then(res => {
                if (res.data?.success) {
                    setStatus('success');
                } else if (res.data?.error === 'Token expired') {
                    setStatus('expired');
                } else {
                    setStatus('error');
                }
            })
            .catch(() => setStatus('error'));
    }, []);

    return (
        <div dir="rtl" className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-lg p-10 max-w-md w-full text-center">
                
                {status === 'loading' && (
                    <div className="space-y-4">
                        <Loader2 className="w-16 h-16 animate-spin text-teal-500 mx-auto" />
                        <h2 className="text-xl font-bold text-slate-700">מאמת את כתובת המייל שלך...</h2>
                    </div>
                )}

                {status === 'success' && (
                    <div className="space-y-5">
                        <div className="bg-green-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto">
                            <CheckCircle className="w-12 h-12 text-green-600" />
                        </div>
                        <h2 className="text-2xl font-black text-slate-900">המייל אומת בהצלחה! 🎉</h2>
                        <p className="text-slate-600 leading-relaxed">
                            כתובת המייל שלך אומתה בהצלחה. כעת תוכל להמשיך לבחירת מסלול הפרסום.
                        </p>
                        <Link to={continueUrl}>
                            <Button className="bg-teal-600 hover:bg-teal-700 text-white w-full text-lg py-6 rounded-xl font-bold mt-2">
                                המשך לבחירת מסלול →
                            </Button>
                        </Link>
                    </div>
                )}

                {status === 'expired' && (
                    <div className="space-y-5">
                        <div className="bg-yellow-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto">
                            <XCircle className="w-12 h-12 text-yellow-600" />
                        </div>
                        <h2 className="text-2xl font-black text-slate-900">הקישור פג תוקף</h2>
                        <p className="text-slate-600 leading-relaxed">
                            קישור האימות תקף ל-24 שעות בלבד. חזור ללוח הבקרה ובקש קישור חדש.
                        </p>
                        <Link to={createPageUrl("Dashboard")}>
                            <Button className="bg-teal-600 hover:bg-teal-700 text-white w-full text-lg py-6 rounded-xl font-bold mt-2">
                                חזור ללוח הבקרה
                            </Button>
                        </Link>
                    </div>
                )}

                {status === 'error' && (
                    <div className="space-y-5">
                        <div className="bg-red-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto">
                            <XCircle className="w-12 h-12 text-red-600" />
                        </div>
                        <h2 className="text-2xl font-black text-slate-900">קישור לא תקין</h2>
                        <p className="text-slate-600 leading-relaxed">
                            לא הצלחנו לאמת את כתובת המייל. ייתכן שהקישור כבר נוצל או שגוי.
                        </p>
                        <Link to={createPageUrl("Dashboard")}>
                            <Button className="bg-teal-600 hover:bg-teal-700 text-white w-full text-lg py-6 rounded-xl font-bold mt-2">
                                חזור ללוח הבקרה
                            </Button>
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}