import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Loader2, Mail, Check, MessageCircle, ArrowLeft, HelpCircle } from 'lucide-react';
import { notifyContactMessage } from '@/functions/notifyContactMessage';
import { Highlight } from '@/components/ds';

// Contact page in the מ'חדש language (24.11.2026); same channels, form and server action as before.

const WHATSAPP_NUMBER = '972535220700';
const WHATSAPP_DISPLAY = '053-522-0700';
const EMAIL = 'info@pirsum-hamonim.com';

const FIELD = 'w-full rounded-[14px] border border-[rgba(17,69,122,0.18)] bg-white px-4 text-[16px] text-[#11457a] placeholder:text-[#9fb2c8] outline-none transition-[border-color,box-shadow] focus:border-[#11457a] focus:shadow-[0_0_0_3px_rgba(17,69,122,0.12)]';

function Field({ id, label, children }) {
    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={id} className="text-[14px] font-bold text-[#11457a]">{label}</label>
            {children}
        </div>
    );
}

export default function ContactPage() {
    const [formData, setFormData] = useState({ name: '', email: '', message: '' });
    const [isLoading, setIsLoading] = useState(false);
    const [status, setStatus] = useState({ type: '', message: '' });

    const handleChange = (e) => {
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setStatus({ type: '', message: '' });

        try {
            // שליחה למנהלים דרך פעולת שרת ממוקדת — הנמענים נקבעים בשרת בלבד
            await notifyContactMessage({
                source: 'site',
                sender_name: formData.name,
                sender_email: formData.email,
                message: formData.message
            });

            setStatus({ type: 'success', message: 'ההודעה נשלחה בהצלחה! ניצור קשר בהקדם.' });
            setFormData({ name: '', email: '', message: '' });
        } catch (error) {
            console.error("Failed to send email:", error);
            setStatus({ type: 'error', message: 'אירעה שגיאה בשליחת ההודעה. אנא נסה שוב מאוחר יותר.' });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div dir="rtl" className="ds-root bg-white">
            <section className="bg-[var(--ds-surface-cream)]">
                <div className="mx-auto max-w-[1100px] px-4 pb-28 pt-14 lg:pb-36 lg:pt-20">
                    <h1 className="text-[38px] font-black leading-[1.2] text-[#11457a] sm:text-[48px] lg:text-[56px]">
                        צור <Highlight>קשר</Highlight>
                    </h1>
                    <p className="mt-5 max-w-[760px] text-[17px] leading-relaxed text-[var(--ds-ink-subtle)] lg:text-[19px]">
                        אנחנו כאן לכל שאלה, הצעה או רעיון. הצוות שלנו ישמח לעזור לך בכל נושא.
                    </p>
                </div>
            </section>

            <div className="mx-auto -mt-20 max-w-[1100px] px-4 pb-16 lg:-mt-24 lg:pb-24">
                <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-10">
                    {/* channels */}
                    <div className="flex flex-col gap-4 lg:pt-6">
                        <a
                            href={`https://wa.me/${WHATSAPP_NUMBER}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-center gap-4 rounded-[20px] bg-[#4fbf26] p-5 text-white shadow-[0_10px_28px_rgba(79,191,38,0.28)] transition-transform hover:-translate-y-0.5 sm:p-6"
                        >
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20"><MessageCircle className="h-6 w-6" /></span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-[13px] font-bold text-white/85">הכי מהיר: וואטסאפ</span>
                                <span className="mt-0.5 block text-[22px] font-black leading-tight" dir="ltr" style={{ textAlign: 'right' }}>{WHATSAPP_DISPLAY}</span>
                                <span className="mt-0.5 block text-[13px] text-white/85">מענה מהיר בשעות הפעילות</span>
                            </span>
                            <ArrowLeft className="h-5 w-5 shrink-0 transition-transform group-hover:-translate-x-1" />
                        </a>

                        <a href={`mailto:${EMAIL}`} className="group flex items-center gap-4 rounded-[20px] border border-[rgba(17,69,122,0.12)] bg-white p-5 [&>*]:min-w-0 [overflow-wrap:anywhere] transition-shadow hover:shadow-[0_8px_24px_rgba(17,69,122,0.1)] sm:p-6">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#fef3cd] text-[#11457a]"><Mail className="h-5 w-5" /></span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-[13px] font-bold text-[#5b7593]">מייל</span>
                                <span className="mt-0.5 block truncate text-[17px] font-bold text-[#11457a]" dir="ltr" style={{ textAlign: 'right' }}>{EMAIL}</span>
                            </span>
                        </a>

                        <Link to={createPageUrl('FAQ')} className="group mt-2 flex items-center gap-3 px-1 text-[15px] text-[#5b7593] hover:text-[#11457a]">
                            <HelpCircle className="h-5 w-5 shrink-0" />
                            <span>אולי התשובה כבר מחכה לך ב<span className="font-bold text-[#11457a] underline-offset-4 group-hover:underline">שאלות ותשובות</span></span>
                        </Link>
                    </div>

                    {/* form */}
                    <div className="rounded-[24px] bg-white p-6 shadow-[0_14px_40px_rgba(17,69,122,0.12)] sm:p-8 lg:p-10">
                        {status.type === 'success' ? (
                            <div className="flex flex-col items-center py-8 text-center">
                                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#4fbf26] text-white"><Check className="h-8 w-8" strokeWidth={3} /></span>
                                <h2 className="mt-5 text-[26px] font-black text-[#11457a]">ההודעה נשלחה!</h2>
                                <p className="mt-2 text-[16px] text-[#5b7593]">{status.message}</p>
                                <button type="button" onClick={() => setStatus({ type: '', message: '' })}
                                    className="mt-8 inline-flex h-12 items-center rounded-full border border-[rgba(17,69,122,0.2)] px-6 text-[15px] font-bold text-[#11457a] hover:border-[#11457a]">
                                    שלח הודעה נוספת
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                                <div>
                                    <h2 className="text-[24px] font-black text-[#11457a]">השאירו הודעה</h2>
                                    <p className="mt-1 text-[14px] text-[#5b7593]">נחזור אליכם למייל שתשאירו כאן.</p>
                                </div>
                                <div className="grid gap-5 sm:grid-cols-2">
                                    <Field id="name" label="שם מלא">
                                        <input id="name" value={formData.name} onChange={handleChange} required className={`${FIELD} h-12`} placeholder="ישראל ישראלי" />
                                    </Field>
                                    <Field id="email" label="כתובת מייל">
                                        <input id="email" type="email" dir="ltr" value={formData.email} onChange={handleChange} required className={`${FIELD} h-12 text-right`} placeholder="example@email.com" />
                                    </Field>
                                </div>
                                <Field id="message" label="ההודעה שלך">
                                    <textarea id="message" value={formData.message} onChange={handleChange} rows={6} required className={`${FIELD} resize-none py-3 leading-relaxed`} placeholder="כיצד נוכל לעזור?" />
                                </Field>

                                {status.type === 'error' && (
                                    <p className="rounded-[14px] bg-[#fdecec] px-4 py-3 text-[14px] text-[#c0392b]">{status.message}</p>
                                )}

                                <button type="submit" disabled={isLoading}
                                    className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-[#11457a] px-8 text-[17px] font-black text-white transition-colors hover:bg-[#0d3761] disabled:opacity-70 sm:self-start">
                                    {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <>שליחת הודעה <ArrowLeft className="h-5 w-5" /></>}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
