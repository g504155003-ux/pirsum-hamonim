import React, { useEffect, useState } from 'react';
import { verifyNewsletterToken } from '@/functions/verifyNewsletterToken';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function VerifyNewsletter() {
    const [status, setStatus] = useState('loading');

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const token = params.get('token');
        const email = params.get('email');

        if (!token || !email) {
            setStatus('error');
            return;
        }

        verifyNewsletterToken({ token, email })
            .then(res => {
                if (res.data?.success) setStatus('success');
                else if (res.data?.error === 'Token expired') setStatus('expired');
                else setStatus('error');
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
                        <h2 className="text-2xl font-black text-slate-900">הצטרפת לקטלוג המבצעים בהצלחה! 🎉</h2>
                        <p className="text-slate-600 leading-relaxed">
                            כתובת המייל שלך אומתה ואתה מנוי לקטלוג המבצעים של פרסום המונים.
                            <br />תקבל עדכונים על מבצעים והטבות ישירות למייל.
                        </p>
                        <Link to="/">
                            <Button className="bg-teal-600 hover:bg-teal-700 text-white w-full text-lg py-6 rounded-xl font-bold mt-2">
                                חזור לעמוד הבית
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
                        <p className="text-slate-600 leading-relaxed">קישור האימות תקף ל-24 שעות. חזור לעמוד הבית וצור בקשה חדשה.</p>
                        <Link to="/">
                            <Button className="bg-teal-600 hover:bg-teal-700 text-white w-full text-lg py-6 rounded-xl font-bold mt-2">
                                חזור לעמוד הבית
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
                        <p className="text-slate-600 leading-relaxed">לא הצלחנו לאמת את כתובת המייל. ייתכן שהקישור כבר נוצל.</p>
                        <Link to="/">
                            <Button className="bg-teal-600 hover:bg-teal-700 text-white w-full text-lg py-6 rounded-xl font-bold mt-2">
                                חזור לעמוד הבית
                            </Button>
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}