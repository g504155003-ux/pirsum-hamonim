import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { CheckCircle, Mail, AlertCircle, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function UnsubscribePage() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [reason, setReason] = useState('');
    const [status, setStatus] = useState('idle'); // idle, loading, success, error
    const [errorMessage, setErrorMessage] = useState('');
    const [checkingOwner, setCheckingOwner] = useState(true);

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const emailParam = urlParams.get('email');
        if (emailParam) {
            const em = decodeURIComponent(emailParam);
            setEmail(em);
            // טוקן חתום מקישור המייל (מאפשר עדכון העדפות ללא התחברות, אם קיים)
            const tParam = urlParams.get('t');
            // בעל עסק? הפנה לעמוד העדפות התראות; אחרת — הצג את טופס ההסרה הרגיל
            base44.functions.invoke('manageNotifPrefsByEmail', { email: em })
                .then((res) => {
                    const data = res?.data || res;
                    if (data?.isOwner) {
                        navigate(`/notification-preferences?email=${encodeURIComponent(em)}${tParam ? `&t=${encodeURIComponent(tParam)}` : ''}`, { replace: true });
                    } else {
                        setCheckingOwner(false);
                    }
                })
                .catch(() => setCheckingOwner(false));
        } else {
            setCheckingOwner(false);
        }
    }, [navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus('loading');
        setErrorMessage('');

        try {
            const response = await base44.functions.invoke('handleUnsubscribe', { email, reason });
            const data = response?.data || response;
            if (data.success) {
                setStatus('success');
            } else {
                setStatus('error');
                setErrorMessage(data.error || 'אירעה שגיאה');
            }
        } catch (error) {
            setStatus('error');
            setErrorMessage(error.message || 'אירעה שגיאה בביטול ההרשמה');
        }
    };

    if (checkingOwner) {
        return (
            <div className="container mx-auto py-20 px-4 flex justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
            </div>
        );
    }

    return (
        <div className="container mx-auto py-12 px-4" dir="rtl">
            <div className="max-w-2xl mx-auto">
                <Card className="card-modern">
                    <CardHeader className="text-center">
                        {status === 'success' ? (
                            <CheckCircle className="mx-auto h-16 w-16 text-green-500 mb-4" />
                        ) : (
                            <Mail className="mx-auto h-16 w-16 text-purple-600 mb-4" />
                        )}
                        <CardTitle className="text-3xl font-bold">
                            {status === 'success' ? 'ביטול ההרשמה בוצע בהצלחה' : 'ביטול הרשמה לתפוצה'}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {status === 'success' ? (
                            <div className="text-center space-y-4">
                                <p className="text-lg text-gray-600">
                                    כתובת המייל <strong>{email}</strong> הוסרה מרשימת התפוצה שלנו.
                                </p>
                                <p className="text-gray-500">
                                    לא תקבל יותר מיילים פרסומיים מ"פרסום המונים".
                                </p>
                                <div className="pt-4">
                                    <a href="/" className="text-purple-600 hover:underline font-semibold">
                                        חזרה לעמוד הבית
                                    </a>
                                </div>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div>
                                    <p className="text-gray-600 mb-4">
                                        מצטערים לראות שאתה עוזב. כתובת המייל שלך תוסר מרשימת התפוצה שלנו.
                                    </p>
                                </div>

                                <div className="bg-gray-50 p-4 rounded-lg">
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        כתובת מייל
                                    </label>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                        required
                                        readOnly={!!new URLSearchParams(window.location.search).get('email')}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                                        למה אתה מבטל את ההרשמה? (אופציונלי)
                                    </label>
                                    <Textarea
                                        value={reason}
                                        onChange={(e) => setReason(e.target.value)}
                                        placeholder="נשמח לשמוע את המשוב שלך..."
                                        rows={4}
                                        className="w-full"
                                    />
                                </div>

                                {status === 'error' && (
                                    <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg">
                                        <AlertCircle className="w-5 h-5" />
                                        <span>{errorMessage}</span>
                                    </div>
                                )}

                                <Button
                                    type="submit"
                                    disabled={status === 'loading'}
                                    className="w-full btn-primary py-3 text-lg"
                                >
                                    {status === 'loading' ? (
                                        <>
                                            <Loader2 className="animate-spin ml-2" />
                                            מבטל הרשמה...
                                        </>
                                    ) : (
                                        'בטל הרשמה'
                                    )}
                                </Button>

                                <p className="text-sm text-gray-500 text-center">
                                    לאחר ביטול ההרשמה, לא תקבל יותר מיילים פרסומיים מהאתר שלנו.
                                </p>
                            </form>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}