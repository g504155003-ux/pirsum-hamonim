import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Loader2, Mail, Send, CheckCircle2, ArrowRight, MapPin, Phone, MessageCircle } from 'lucide-react';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { motion } from 'framer-motion';

const WHATSAPP_NUMBER = '972535220700';
const WHATSAPP_DISPLAY = '053-522-0700';

export default function ContactPage() {
    const navigate = useNavigate();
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
            const emailContent = `
                <div dir="rtl">
                    <h3>פנייה חדשה התקבלה דרך טופס צור הקשר:</h3>
                    <p><strong>שם הפונה:</strong> ${formData.name}</p>
                    <p><strong>דוא"ל לחזרה:</strong> ${formData.email}</p>
                    <hr />
                    <p><strong>תוכן ההודעה:</strong></p>
                    <p>${formData.message.replace(/\n/g, '<br>')}</p>
                </div>
            `;

            // שליחה במקביל ל-2 המיילים דרך Resend
            await Promise.all([
                sendEmailViaResend({
                    to: 'g504155003@gmail.com',
                    subject: `פנייה חדשה מאתר "פרסום המונים" מאת: ${formData.name}`,
                    html: emailContent,
                    from_name: 'טופס צור קשר (פרסום המונים)',
                    reply_to: formData.email,
                    raw_html: true
                }).catch(err => console.error("Failed to send to gmail:", err)),

                sendEmailViaResend({
                    to: 'info@pirsum-hamonim.com',
                    subject: `פנייה חדשה מאתר "פרסום המונים" מאת: ${formData.name}`,
                    html: emailContent,
                    from_name: 'טופס צור קשר (פרסום המונים)',
                    reply_to: formData.email,
                    raw_html: true
                }).catch(err => console.error("Failed to send to info:", err))
            ]);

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
        <div className="min-h-screen bg-[#F8F9FA] py-12 md:py-20">
            <div className="container mx-auto px-4">
                <div className="max-w-5xl mx-auto">
                    
                    <div className="grid md:grid-cols-2 gap-12 items-start">
                        {/* Info Section */}
                        <motion.div 
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="space-y-8"
                        >
                            <div>
                                <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-6 tracking-tight">
                                    צור קשר
                                    <span className="text-teal-600 text-5xl">.</span>
                                </h1>
                                <p className="text-xl text-slate-500 leading-relaxed">
                                    אנחנו כאן לכל שאלה, הצעה או רעיון. 
                                    <br/>
                                    הצוות שלנו ישמח לעזור לך בכל נושא.
                                </p>
                            </div>

                            <div className="space-y-6">
                                <div className="flex items-start gap-4 p-6 bg-white rounded-2xl border border-slate-100 shadow-sm">
                                    <div className="bg-teal-50 p-3 rounded-xl">
                                        <Mail className="w-6 h-6 text-teal-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-slate-900 mb-1">מייל</h3>
                                        <p className="text-slate-500">info@pirsum-hamonim.com</p>
                                    </div>
                                </div>

                                <a 
                                    href={`https://wa.me/${WHATSAPP_NUMBER}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-start gap-4 p-6 bg-white rounded-2xl border-2 border-[#25D366]/30 hover:border-[#25D366] shadow-sm hover:shadow-md transition-all group"
                                >
                                    <div className="bg-[#25D366]/10 p-3 rounded-xl group-hover:bg-[#25D366]/20 transition-colors">
                                        <MessageCircle className="w-6 h-6 text-[#25D366]" fill="#25D366" />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="font-bold text-slate-900 mb-1 flex items-center gap-2">
                                            וואטסאפ
                                            <span className="bg-[#25D366] text-white text-xs font-bold px-2 py-0.5 rounded-full">
                                                לחץ לפתיחת צ'אט
                                            </span>
                                        </h3>
                                        <p className="text-slate-700 font-semibold text-lg" dir="ltr">{WHATSAPP_DISPLAY}</p>
                                        <p className="text-sm text-slate-500 mt-1">מענה מהיר בשעות הפעילות</p>
                                    </div>
                                </a>

                            </div>
                        </motion.div>

                        {/* Form Section */}
                        <motion.div 
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.1 }}
                            className="bg-white p-8 md:p-10 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100"
                        >
                            {status.type === 'success' ? (
                                <div className="text-center py-10">
                                    <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
                                        <CheckCircle2 className="w-10 h-10 text-green-500" />
                                    </div>
                                    <h3 className="text-2xl font-bold text-slate-900 mb-2">ההודעה נשלחה!</h3>
                                    <p className="text-slate-500 mb-8">{status.message}</p>
                                    <Button onClick={() => setStatus({type: '', message: ''})} variant="outline" className="w-full h-12">
                                        שלח הודעה נוספת
                                    </Button>
                                </div>
                            ) : (
                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="name" className="text-slate-700 font-medium">שם מלא</Label>
                                        <Input 
                                            id="name" 
                                            value={formData.name} 
                                            onChange={handleChange} 
                                            required 
                                            className="h-12 bg-slate-50 border-slate-200 focus:bg-white transition-all" 
                                            placeholder="ישראל ישראלי"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="email" className="text-slate-700 font-medium">כתובת מייל</Label>
                                        <Input 
                                            id="email" 
                                            type="email" 
                                            value={formData.email} 
                                            onChange={handleChange} 
                                            required 
                                            className="h-12 bg-slate-50 border-slate-200 focus:bg-white transition-all" 
                                            placeholder="example@email.com"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="message" className="text-slate-700 font-medium">ההודעה שלך</Label>
                                        <Textarea 
                                            id="message" 
                                            value={formData.message} 
                                            onChange={handleChange} 
                                            rows={5} 
                                            required 
                                            className="bg-slate-50 border-slate-200 focus:bg-white transition-all resize-none" 
                                            placeholder="כיצד נוכל לעזור?"
                                        />
                                    </div>
                                    
                                    <Button 
                                        type="submit" 
                                        className="w-full h-14 bg-slate-900 hover:bg-slate-800 text-white font-bold text-lg rounded-xl shadow-lg shadow-slate-900/10" 
                                        disabled={isLoading}
                                    >
                                        {isLoading ? (
                                            <Loader2 className="animate-spin w-5 h-5" />
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                <span>שלח הודעה</span>
                                                <Send className="w-4 h-4" />
                                            </div>
                                        )}
                                    </Button>

                                    {status.type === 'error' && (
                                        <p className="text-sm text-red-500 text-center bg-red-50 p-3 rounded-lg">
                                            {status.message}
                                        </p>
                                    )}
                                </form>
                            )}
                        </motion.div>
                    </div>

                </div>
            </div>
        </div>
    );
}