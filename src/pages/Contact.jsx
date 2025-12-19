import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Loader2, Mail, Send, CheckCircle, ArrowRight } from 'lucide-react';
import { SendEmail } from '@/integrations/Core';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';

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

            // שליחה דרך base44 ל-g504155003@gmail.com
            await SendEmail({
                to: 'g504155003@gmail.com',
                subject: `פנייה חדשה מאתר "פרסום המונים" מאת: ${formData.name}`,
                body: emailContent,
                from_name: 'טופס צור קשר (פרסום המונים)'
            });

            // שליחה דרך resend ל-info@pirsum-hamonim.com
            await sendEmailViaResend({
                to: 'info@pirsum-hamonim.com',
                subject: `פנייה חדשה מאתר "פרסום המונים" מאת: ${formData.name}`,
                html: emailContent,
                from_name: 'טופס צור קשר - פרסום המונים',
                reply_to: formData.email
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
        <div className="container mx-auto py-12" dir="rtl">
            <div className="max-w-2xl mx-auto">
                <Card className="card-modern p-4">
                    <CardHeader className="text-center">
                        <Mail className="mx-auto h-16 w-16 text-purple-600" />
                        <CardTitle className="mt-4 text-4xl font-extrabold text-gray-800">צור קשר</CardTitle>
                        <CardDescription className="mt-2 text-xl text-gray-600">
                            יש לך שאלה, הערה או רעיון? נשמח לשמוע ממך!
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="mt-6">
                        {status.type === 'success' ? (
                            <div className="text-center p-8 bg-green-50 rounded-2xl">
                                <CheckCircle className="mx-auto h-16 w-16 text-green-500" />
                                <h3 className="mt-4 text-2xl font-semibold text-green-800">ההודעה נשלחה!</h3>
                                <p className="mt-2 text-gray-600">{status.message}</p>
                                <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
                                    <Button onClick={() => navigate(-1)} className="btn-primary px-8 py-3">
                                        <ArrowRight className="w-5 h-5 ml-2" />
                                        חזרה
                                    </Button>
                                    <Button onClick={() => setStatus({type: '', message: ''})} variant="outline" className="px-8 py-3">
                                        שלח הודעה נוספת
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="space-y-2">
                                    <Label htmlFor="name" className="text-md font-semibold">שם מלא</Label>
                                    <Input id="name" value={formData.name} onChange={handleChange} required className="h-12 text-md rounded-xl" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email" className="text-md font-semibold">כתובת מייל</Label>
                                    <Input id="email" type="email" value={formData.email} onChange={handleChange} required className="h-12 text-md rounded-xl" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="message" className="text-md font-semibold">ההודעה שלך</Label>
                                    <Textarea id="message" value={formData.message} onChange={handleChange} rows={6} required className="text-md rounded-xl" />
                                </div>
                                <button type="submit" className="btn-primary w-full py-4 text-lg" disabled={isLoading}>
                                    {isLoading ? (
                                        <Loader2 className="animate-spin mx-auto" />
                                    ) : (
                                        <div className="flex items-center justify-center gap-2">
                                            <Send className="w-5 h-5" />
                                            <span>שלח הודעה</span>
                                        </div>
                                    )}
                                </button>
                                {status.type === 'error' && (
                                    <p className="text-sm text-red-500 text-center">{status.message}</p>
                                )}
                            </form>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}