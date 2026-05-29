import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Mail, MessageCircle, CheckCircle2, Loader2, ExternalLink } from 'lucide-react';
import { subscribeNewsletter } from '@/functions/subscribeNewsletter';
import { base44 } from '@/api/base44Client';

export default function NewsletterSignupModal({ open, onClose }) {
    const [step, setStep] = useState('choose'); // choose | email-form | whatsapp-form | email-sent | success
    const [email, setEmail] = useState('');
    const [whatsapp, setWhatsapp] = useState('');
    const [name, setName] = useState('');
    const [agreed, setAgreed] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const pollingRef = useRef(null);

    // Poll for verification after email is sent
    useEffect(() => {
        if (step === 'email-sent' && email) {
            pollingRef.current = setInterval(async () => {
                try {
                    const results = await base44.entities.NewsletterSubscriber.filter({ email, is_verified: true, is_active: true });
                    if (results && results.length > 0) {
                        clearInterval(pollingRef.current);
                        setStep('success');
                    }
                } catch {}
            }, 3000);
        }
        return () => {
            if (pollingRef.current) clearInterval(pollingRef.current);
        };
    }, [step, email]);

    const handleClose = () => {
        setStep('choose');
        setEmail('');
        setWhatsapp('');
        setName('');
        setAgreed(false);
        setError('');
        onClose();
    };

    const handleEmailSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim()) {
            setError('נא להזין שם');
            return;
        }
        if (!email || !email.includes('@')) {
            setError('נא להזין כתובת מייל תקינה');
            return;
        }
        if (!agreed) {
            setError('יש לאשר את קבלת העדכונים כדי להמשיך');
            return;
        }
        setIsLoading(true);
        setError('');
        const res = await subscribeNewsletter({ subscription_type: 'email', email });
        setIsLoading(false);
        if (res.data?.already_exists) {
            setStep('success');
        } else if (res.data?.success) {
            setStep('email-sent');
        } else {
            setError('שגיאה בשליחה, נסה שוב');
        }
    };

    const handleWhatsappSubmit = async (e) => {
        e.preventDefault();
        if (!name.trim()) {
            setError('נא להזין שם');
            return;
        }
        if (!whatsapp || whatsapp.length < 9) {
            setError('נא להזין מספר טלפון תקין');
            return;
        }
        if (!agreed) {
            setError('יש לאשר את קבלת העדכונים כדי להמשיך');
            return;
        }
        setIsLoading(true);
        setError('');
        const res = await subscribeNewsletter({ subscription_type: 'whatsapp', whatsapp });
        setIsLoading(false);
        if (res.data?.success) {
            setStep('success');
        } else {
            setError('שגיאה בשמירה, נסה שוב');
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent dir="rtl" className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="text-xl font-black text-slate-900">
                        🎁 הצטרפות לניוזלטר המבצעים
                    </DialogTitle>
                </DialogHeader>

                {/* STEP: choose */}
                {step === 'choose' && (
                    <div className="space-y-4 py-2">
                        <p className="text-slate-600 text-sm leading-relaxed">
                            בחר כיצד תרצה לקבל עדכונים על מבצעים והטבות של עסקים באתר:
                        </p>
                        <button
                            onClick={() => setStep('email-form')}
                            className="w-full flex items-center gap-4 p-4 rounded-xl border-2 border-slate-200 hover:border-teal-400 hover:bg-teal-50 transition-all text-right"
                        >
                            <div className="w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center flex-shrink-0">
                                <Mail className="w-6 h-6 text-teal-600" />
                            </div>
                            <div>
                                <div className="font-bold text-slate-900">כתובת מייל</div>
                                <div className="text-xs text-slate-500 mt-0.5">יישלח מייל אימות לאחר ההרשמה</div>
                            </div>
                        </button>
                        <button
                            onClick={() => setStep('whatsapp-form')}
                            className="w-full flex items-center gap-4 p-4 rounded-xl border-2 border-slate-200 hover:border-green-400 hover:bg-green-50 transition-all text-right"
                        >
                            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
                                <MessageCircle className="w-6 h-6 text-green-600" />
                            </div>
                            <div>
                                <div className="font-bold text-slate-900">מספר WhatsApp</div>
                                <div className="text-xs text-slate-500 mt-0.5">מבצעים ישירות לוואטסאפ שלך</div>
                            </div>
                        </button>
                    </div>
                )}

                {/* STEP: email form */}
                {step === 'email-form' && (
                    <form onSubmit={handleEmailSubmit} className="space-y-4 py-2">
                        <p className="text-slate-600 text-sm">הזן את פרטיך ונשלח לך קישור אימות:</p>
                        <Input
                            type="text"
                            placeholder="שם מלא"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            autoFocus
                        />
                        <Input
                            type="email"
                            placeholder="your@email.com"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            className="text-left"
                            dir="ltr"
                        />
                        <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                            <Checkbox
                                id="agree-email"
                                checked={agreed}
                                onCheckedChange={setAgreed}
                                className="mt-0.5 flex-shrink-0"
                            />
                            <label htmlFor="agree-email" className="text-sm text-slate-600 cursor-pointer leading-relaxed">
                                אני מסכים/ה לקבל עדכונים על <strong>מבצעים והטבות בלבד</strong> מעסקים המפורסמים באתר. ניתן לבטל בכל עת.
                            </label>
                        </div>
                        {error && <p className="text-red-500 text-sm">{error}</p>}
                        <div className="flex gap-2">
                            <Button type="submit" className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-bold" disabled={isLoading || !agreed}>
                                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'שלח קישור אימות'}
                            </Button>
                            <Button type="button" variant="outline" onClick={() => setStep('choose')}>חזור</Button>
                        </div>
                    </form>
                )}

                {/* STEP: whatsapp form */}
                {step === 'whatsapp-form' && (
                    <form onSubmit={handleWhatsappSubmit} className="space-y-4 py-2">
                        <p className="text-slate-600 text-sm">הזן את פרטיך:</p>
                        <Input
                            type="text"
                            placeholder="שם מלא"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            autoFocus
                        />
                        <Input
                            type="tel"
                            placeholder="050-0000000"
                            value={whatsapp}
                            onChange={e => setWhatsapp(e.target.value)}
                            dir="ltr"
                            className="text-left"
                        />
                        <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                            <Checkbox
                                id="agree-whatsapp"
                                checked={agreed}
                                onCheckedChange={setAgreed}
                                className="mt-0.5 flex-shrink-0"
                            />
                            <label htmlFor="agree-whatsapp" className="text-sm text-slate-600 cursor-pointer leading-relaxed">
                                אני מסכים/ה לקבל עדכונים על <strong>מבצעים והטבות בלבד</strong> מעסקים המפורסמים באתר. ניתן לבטל בכל עת.
                            </label>
                        </div>
                        {error && <p className="text-red-500 text-sm">{error}</p>}
                        <div className="flex gap-2">
                            <Button type="submit" className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold" disabled={isLoading || !agreed}>
                                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'הירשם'}
                            </Button>
                            <Button type="button" variant="outline" onClick={() => setStep('choose')}>חזור</Button>
                        </div>
                    </form>
                )}

                {/* STEP: email sent */}
                {step === 'email-sent' && (
                    <div className="py-4 text-center space-y-4">
                        <div className="relative w-16 h-16 mx-auto">
                            <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center">
                                <Mail className="w-8 h-8 text-teal-600" />
                            </div>
                            <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-white rounded-full flex items-center justify-center">
                                <Loader2 className="w-4 h-4 text-teal-500 animate-spin" />
                            </div>
                        </div>
                        <h3 className="text-lg font-black text-slate-900">נשלח קישור אימות! 📬</h3>
                        <p className="text-slate-600 text-sm leading-relaxed">
                            שלחנו מייל לכתובת <strong>{email}</strong>.<br />
                            לחץ על הקישור במייל כדי לאשר — העמוד יתעדכן אוטומטית.
                        </p>

                        {/* Open email link */}
                        {email && (
                            <a
                                href={`https://mail.google.com/mail/u/?authuser=${encodeURIComponent(email)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 text-sm font-bold text-teal-600 hover:text-teal-700 underline underline-offset-2"
                            >
                                <ExternalLink className="w-4 h-4" />
                                פתח את תיבת המייל שלך
                            </a>
                        )}

                        {/* Spam tip */}
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-right">
                            <p className="text-amber-800 text-xs font-bold mb-1">לא רואה את המייל? 🔍</p>
                            <p className="text-amber-700 text-xs leading-relaxed">
                                לפעמים מיילים חשובים מגיעים לתיקיית הספאם בטעות. כדאי לבדוק שם, ואם מצאת — סמן אותנו כ"לא ספאם" כדי לקבל את כל ההטבות ישירות לתיבה הראשית.
                            </p>
                        </div>

                        <Button variant="ghost" onClick={handleClose} className="text-slate-400 hover:text-slate-600 text-sm w-full">אאמת מאוחר יותר</Button>
                    </div>
                )}

                {/* STEP: success */}
                {step === 'success' && (
                    <div className="py-4 text-center space-y-4">
                        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto animate-bounce">
                            <CheckCircle2 className="w-10 h-10 text-green-600" />
                        </div>
                        <h3 className="text-xl font-black text-slate-900">אושר בהצלחה! 🎉</h3>
                        <p className="text-slate-600 text-sm leading-relaxed">
                            ברוך הבא לקהילת המבצעים שלנו!<br />
                            מעכשיו תקבל ישירות לתיבה שלך עדכונים על מבצעים והטבות בלעדיות מהעסקים באתר.
                        </p>
                        {email && (
                            <p className="text-xs text-slate-400">שלחנו לך מייל אישור לכתובת <strong>{email}</strong></p>
                        )}
                        <Button onClick={handleClose} className="bg-green-600 hover:bg-green-700 text-white w-full font-bold text-base py-3">מצוין, תודה! 👍</Button>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}