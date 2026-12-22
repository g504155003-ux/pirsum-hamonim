import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Mail, MessageCircle, CheckCircle2, Loader2, ExternalLink, ChevronLeft } from 'lucide-react';
import { subscribeNewsletter } from '@/functions/subscribeNewsletter';
import { base44 } from '@/api/base44Client';
import { Button, Smile } from '@/components/ds';

// Sign-up window for "קטלוג המבצעים" (the deals catalog mailing), in the מ'חדש design.
// Logic is unchanged: choose email / WhatsApp → details + consent → verification (email) or done (WhatsApp).

const FIELD = 'h-11 rounded-[14px] border-[var(--ds-border-soft)] bg-white px-4 text-[15px] text-[var(--ds-blue)] placeholder:text-[rgba(17,69,122,0.45)] focus-visible:border-[var(--ds-blue)] focus-visible:ring-2 focus-visible:ring-[var(--ds-yellow)] focus-visible:ring-offset-0';
const CHOICE = 'group flex w-full items-center gap-4 rounded-[18px] border-[0.5px] border-[rgba(17,69,122,0.35)] bg-white p-4 text-right transition-colors hover:border-[var(--ds-blue)] hover:bg-[var(--ds-surface-cream)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-yellow)]';

function Consent({ id, checked, onChange }) {
    return (
        <div className="flex items-start gap-3 rounded-[14px] border border-[var(--ds-border-soft)] bg-[var(--ds-surface-cream)] p-3">
            <Checkbox id={id} checked={checked} onCheckedChange={onChange} className="mt-0.5 flex-shrink-0 border-[var(--ds-blue)] data-[state=checked]:bg-[var(--ds-blue)]" />
            <label htmlFor={id} className="cursor-pointer text-[13.5px] leading-relaxed text-[var(--ds-blue)]">
                אני מסכים/ה לקבל עדכונים על <strong>מבצעים והטבות בלבד</strong> מעסקים המפורסמים באתר. ניתן לבטל בכל עת.
            </label>
        </div>
    );
}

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
            <DialogContent dir="rtl" className="ds-root max-w-md gap-0 rounded-[25px] border-[0.5px] border-[rgba(17,69,122,0.5)] bg-white p-6 sm:rounded-[25px]">
                <DialogHeader className="mb-4 space-y-0 text-right sm:text-right">
                    <div className="flex items-center gap-3">
                        <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[var(--ds-green)]"><Smile color="#fff" className="h-7 w-7" /></span>
                        <DialogTitle className="text-[22px] font-black leading-tight text-[var(--ds-blue)]">הצטרפות לקטלוג המבצעים</DialogTitle>
                    </div>
                </DialogHeader>

                {/* STEP: choose */}
                {step === 'choose' && (
                    <div className="space-y-3">
                        <p className="mb-1 text-[14.5px] leading-relaxed text-[var(--ds-blue)]">
                            בחרו איך תרצו לקבל את קטלוג המבצעים וההטבות של העסקים באתר:
                        </p>
                        <button type="button" onClick={() => setStep('email-form')} className={CHOICE}>
                            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] bg-[var(--ds-surface-blue)]">
                                <Mail className="h-6 w-6 text-[var(--ds-blue)]" />
                            </span>
                            <span className="flex-1">
                                <span className="block text-[16px] font-bold text-[var(--ds-blue)]">כתובת מייל</span>
                                <span className="mt-0.5 block text-[13px] text-[rgba(17,69,122,0.7)]">הקטלוג ישירות למייל</span>
                            </span>
                            <ChevronLeft className="h-5 w-5 text-[var(--ds-blue)] transition-transform group-hover:-translate-x-1" />
                        </button>
                        <button type="button" onClick={() => setStep('whatsapp-form')} className={CHOICE}>
                            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] bg-[#e6f6df]">
                                <MessageCircle className="h-6 w-6 text-[#2f8f10]" />
                            </span>
                            <span className="flex-1">
                                <span className="block text-[16px] font-bold text-[var(--ds-blue)]">וואטסאפ</span>
                                <span className="mt-0.5 block text-[13px] text-[rgba(17,69,122,0.7)]">הקטלוג ישירות לוואטסאפ</span>
                            </span>
                            <ChevronLeft className="h-5 w-5 text-[var(--ds-blue)] transition-transform group-hover:-translate-x-1" />
                        </button>
                    </div>
                )}

                {/* STEP: email form */}
                {step === 'email-form' && (
                    <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                        <p className="text-[14.5px] text-[var(--ds-blue)]">מזינים פרטים ושולחים לכם קישור אימות:</p>
                        <Input type="text" placeholder="שם מלא" value={name} onChange={(e) => setName(e.target.value)} autoFocus className={FIELD} />
                        <Input type="email" placeholder="your@email.com" value={email} onChange={(e) => setEmail(e.target.value)} className={`${FIELD} text-left`} dir="ltr" />
                        <Consent id="agree-email" checked={agreed} onChange={setAgreed} />
                        {error && <p role="alert" className="text-[13.5px] font-semibold text-red-600">{error}</p>}
                        <div className="flex gap-2 pt-1">
                            <Button type="submit" variant="primary" className="flex-1" disabled={isLoading || !agreed}>
                                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'שלחו לי קישור אימות'}
                            </Button>
                            <Button type="button" variant="outline" onClick={() => setStep('choose')}>חזרה</Button>
                        </div>
                    </form>
                )}

                {/* STEP: whatsapp form */}
                {step === 'whatsapp-form' && (
                    <form onSubmit={handleWhatsappSubmit} className="space-y-3.5">
                        <p className="text-[14.5px] text-[var(--ds-blue)]">מזינים פרטים ומצטרפים:</p>
                        <Input type="text" placeholder="שם מלא" value={name} onChange={(e) => setName(e.target.value)} autoFocus className={FIELD} />
                        <Input type="tel" placeholder="050-0000000" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} dir="ltr" className={`${FIELD} text-left`} />
                        <Consent id="agree-whatsapp" checked={agreed} onChange={setAgreed} />
                        {error && <p role="alert" className="text-[13.5px] font-semibold text-red-600">{error}</p>}
                        <div className="flex gap-2 pt-1">
                            <Button type="submit" variant="whatsapp" className="flex-1" disabled={isLoading || !agreed}>
                                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'הצטרפות'}
                            </Button>
                            <Button type="button" variant="outline" onClick={() => setStep('choose')}>חזרה</Button>
                        </div>
                    </form>
                )}

                {/* STEP: email sent */}
                {step === 'email-sent' && (
                    <div className="space-y-4 text-center">
                        <div className="relative mx-auto h-16 w-16">
                            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--ds-surface-blue)]">
                                <Mail className="h-8 w-8 text-[var(--ds-blue)]" />
                            </div>
                            <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-white">
                                <Loader2 className="h-4 w-4 animate-spin text-[var(--ds-blue)]" />
                            </div>
                        </div>
                        <h3 className="text-[20px] font-black text-[var(--ds-blue)]">נשלח קישור אימות</h3>
                        <p className="text-[14.5px] leading-relaxed text-[var(--ds-blue)]">
                            שלחנו מייל לכתובת <strong dir="ltr">{email}</strong>.<br />
                            לוחצים על הקישור במייל כדי לאשר, והחלון יתעדכן אוטומטית.
                        </p>

                        {email && (
                            <a
                                href={`https://mail.google.com/mail/u/?authuser=${encodeURIComponent(email)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 text-[14px] font-bold text-[var(--ds-blue)] underline underline-offset-4 hover:no-underline"
                            >
                                <ExternalLink className="h-4 w-4" />
                                פתיחת תיבת המייל
                            </a>
                        )}

                        <div className="rounded-[14px] border border-[var(--ds-yellow)] bg-[#fef3cd] p-3 text-right">
                            <p className="mb-1 text-[13px] font-bold text-[var(--ds-blue)]">לא רואים את המייל?</p>
                            <p className="text-[12.5px] leading-relaxed text-[var(--ds-blue)]">
                                לפעמים מיילים חשובים מגיעים לתיקיית הספאם בטעות. כדאי לבדוק שם, ואם מצאתם, לסמן אותנו כ"לא ספאם" כדי לקבל את הקטלוג לתיבה הראשית.
                            </p>
                        </div>

                        <Button type="button" variant="ghost" onClick={handleClose} className="w-full">אאמת מאוחר יותר</Button>
                    </div>
                )}

                {/* STEP: success */}
                {step === 'success' && (
                    <div className="space-y-4 text-center">
                        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#e6f6df]">
                            <CheckCircle2 className="h-10 w-10 text-[#2f8f10]" />
                        </div>
                        <h3 className="text-[22px] font-black text-[var(--ds-blue)]">ההצטרפות אושרה</h3>
                        <p className="text-[14.5px] leading-relaxed text-[var(--ds-blue)]">
                            ברוכים הבאים לקהילת המבצעים שלנו!<br />
                            מעכשיו תקבלו את קטלוג המבצעים וההטבות מהעסקים באתר.
                        </p>
                        {email && (
                            <p className="text-[12.5px] text-[rgba(17,69,122,0.7)]">שלחנו מייל אישור לכתובת <strong dir="ltr">{email}</strong></p>
                        )}
                        <Button type="button" variant="yellow" onClick={handleClose} className="w-full">מצוין, תודה</Button>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
