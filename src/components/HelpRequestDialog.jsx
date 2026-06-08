import React, { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, PhoneCall, CheckCircle, MessageCircle } from 'lucide-react';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';

const WHATSAPP_NUMBER = '972535220700';
const WHATSAPP_HELP_MESSAGE = 'אני מנסה להירשם אני צריך עזרה';

const TIME_SLOTS = [
    { value: '9-12', label: '09:00 - 12:00 בבוקר' },
    { value: '12-14', label: '12:00 - 14:00 בצהריים' },
    { value: '14-17', label: '14:00 - 17:00 אחר הצהריים' },
    { value: '17-20', label: '17:00 - 20:00 בערב' },
    { value: 'any', label: 'כל זמן נוח' },
];

export default function HelpRequestDialog({ open, onOpenChange, user }) {
    const [phone, setPhone] = useState('');
    const [timeSlot, setTimeSlot] = useState('');
    const [reason, setReason] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);

    useEffect(() => {
        if (open) {
            setSuccess(false);
            setPhone('');
            setTimeSlot('');
            setReason('');
        }
    }, [open]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!phone.trim()) {
            alert('נא להזין מספר טלפון');
            return;
        }
        if (!timeSlot) {
            alert('נא לבחור שעות נוחות לחזרה');
            return;
        }

        setIsSubmitting(true);
        try {
            const timeSlotLabel = TIME_SLOTS.find(t => t.value === timeSlot)?.label || timeSlot;
            const senderName = user?.full_name || 'לא ידוע';
            const senderEmail = user?.email || 'לא ידוע';

            const emailBody = `
                <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2 style="color: #0d9488;">📞 בקשה חדשה לעזרה טלפונית</h2>
                    <div style="background-color: #f0fdfa; padding: 15px; border-radius: 8px; border-right: 4px solid #0d9488; margin: 15px 0;">
                        <p style="margin: 5px 0;"><strong>שם:</strong> ${senderName}</p>
                        <p style="margin: 5px 0;"><strong>מייל:</strong> ${senderEmail}</p>
                        <p style="margin: 5px 0;"><strong>📱 טלפון:</strong> <a href="tel:${phone}" style="color: #0d9488; font-weight: bold;">${phone}</a></p>
                        <p style="margin: 5px 0;"><strong>🕐 שעות נוחות לחזרה:</strong> ${timeSlotLabel}</p>
                    </div>
                    ${reason ? `
                        <div style="background-color: #f9fafb; padding: 15px; border-radius: 8px; margin: 15px 0;">
                            <p style="margin: 0; font-weight: bold; color: #374151;">במה הוא צריך עזרה:</p>
                            <p style="margin: 8px 0 0 0; color: #4b5563; white-space: pre-wrap;">${reason}</p>
                        </div>
                    ` : '<p style="color: #9ca3af; font-style: italic;">המשתמש לא ציין סיבה ספציפית</p>'}
                    <hr style="margin: 20px 0; border: 1px solid #e5e7eb;">
                    <p style="color: #6b7280; font-size: 13px;">בקשה זו נשלחה מטופס הרשמת העסקים באתר פרסום המונים</p>
                </div>
            `;

            const subject = `📞 בקשה לעזרה טלפונית - ${senderName}`;

            // הודעה לבעל העסק — מעודדת לסיים את הרישום
            const ownerEmailBody = `
                <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px 20px; color: #1e293b;">
                    <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; padding: 32px; text-align: center; margin-bottom: 28px;">
                        <h1 style="color: #ffffff; font-size: 26px; font-weight: 800; margin: 0 0 8px 0;">פרסום המונים</h1>
                        <p style="color: #94a3b8; margin: 0; font-size: 15px;">הפלטפורמה המובילה לעסקים בקהילה</p>
                    </div>

                    <p style="font-size: 17px; line-height: 1.8; color: #374151; margin-bottom: 16px;">
                        שלום ${senderName},
                    </p>
                    <p style="font-size: 16px; line-height: 1.8; color: #374151; margin-bottom: 16px;">
                        ראינו שהתחלת לרשום את העסק שלך במערכת שלנו — ונשמח לדעת: האם קרה משהו שעצר אותך? 
                        אולי משהו לא היה ברור מספיק, או שפשוט לא מצאת את הזמן?
                    </p>
                    <p style="font-size: 16px; line-height: 1.8; color: #374151; margin-bottom: 24px;">
                        אנחנו כאן בשבילך ונשמח לעזור לך להשלים את הרישום ולפרסם את העסק שלך — שלב אחד קצר ואתה בפנים!
                    </p>

                    <div style="background: #f0fdfa; border-right: 4px solid #0d9488; border-radius: 8px; padding: 18px 20px; margin-bottom: 28px;">
                        <p style="margin: 0; font-size: 15px; color: #134e4a; font-weight: 600;">
                            💬 תרגיש בנוח להגיב למייל הזה — נחזור אליך בהקדם האפשרי.
                        </p>
                    </div>

                    <p style="font-size: 15px; color: #6b7280; margin-bottom: 4px;">בהצלחה,</p>
                    <p style="font-size: 15px; font-weight: 700; color: #0f172a; margin: 0;">צוות פרסום המונים</p>

                    <hr style="margin: 28px 0; border: none; border-top: 1px solid #e5e7eb;">
                    <p style="font-size: 12px; color: #9ca3af; text-align: center;">
                        קיבלת מייל זה כי פנית לתמיכה שלנו דרך אתר פרסום המונים
                    </p>
                </div>
            `;

            // שליחה למנהל, לכתובת הנוספת, ולבעל העסק עצמו
            const requests = [
                sendEmailViaResend({
                    to: 'g504155003@gmail.com',
                    subject,
                    html: emailBody,
                    from_name: 'מערכת פרסום המונים'
                }),
                sendEmailViaResend({
                    to: 'chevije.ga@gmail.com',
                    subject,
                    html: emailBody,
                    from_name: 'מערכת פרסום המונים'
                })
            ];

            // שליחת מייל לבעל העסק אם יש כתובת מייל
            if (user?.email) {
                requests.push(
                    sendEmailViaResend({
                        to: user.email,
                        subject: 'מדוע לא סיימתם את הרישום?',
                        html: ownerEmailBody,
                        from_name: 'פרסום המונים'
                    })
                );
            }

            await Promise.all(requests);

            setSuccess(true);
        } catch (err) {
            console.error('Failed to send help request:', err);
            alert('אירעה שגיאה בשליחת הבקשה. אנא נסו שוב.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg" dir="rtl">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold flex items-center gap-2">
                        <PhoneCall className="w-5 h-5 text-teal-600" />
                        בקשה לעזרה טלפונית
                    </DialogTitle>
                    <DialogDescription className="text-right">
                        נשמח לחזור אליך ולעזור במילוי הטופס. השאר את הפרטים ונחזור אליך בהקדם.
                    </DialogDescription>
                </DialogHeader>

                {success ? (
                    <div className="py-8 text-center">
                        <div className="bg-green-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                            <CheckCircle className="w-10 h-10 text-green-600" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">
                            הבקשה נשלחה בהצלחה!
                        </h3>
                        <p className="text-slate-600 mb-6">
                            ניצור איתך קשר בהקדם בזמן שבחרת.
                        </p>
                        <Button onClick={() => onOpenChange(false)} className="bg-teal-600 hover:bg-teal-700">
                            סגור
                        </Button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                        {/* כפתור וואטסאפ - אפשרות מהירה */}
                        <a
                            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_HELP_MESSAGE)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-2 w-full bg-[#25D366] hover:bg-[#1ebe5b] text-white font-bold py-3 px-4 rounded-lg shadow-sm transition-colors"
                        >
                            <MessageCircle className="w-5 h-5" fill="white" />
                            פתיחת צ'אט מהיר בוואטסאפ
                        </a>
                        
                        <div className="relative flex items-center py-1">
                            <div className="flex-grow border-t border-slate-200"></div>
                            <span className="flex-shrink mx-3 text-xs text-slate-400 font-medium">או השאר פרטים לחזרה טלפונית</span>
                            <div className="flex-grow border-t border-slate-200"></div>
                        </div>

                        <div>
                            <Label htmlFor="help-phone" className="text-sm font-semibold">
                                מספר טלפון <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="help-phone"
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="050-1234567"
                                className="mt-1"
                                dir="ltr"
                                required
                            />
                        </div>

                        <div>
                            <Label htmlFor="help-time" className="text-sm font-semibold">
                                שעות נוחות לחזרה <span className="text-red-500">*</span>
                            </Label>
                            <Select value={timeSlot} onValueChange={setTimeSlot}>
                                <SelectTrigger id="help-time" className="mt-1">
                                    <SelectValue placeholder="בחר שעות נוחות" />
                                </SelectTrigger>
                                <SelectContent>
                                    {TIME_SLOTS.map(slot => (
                                        <SelectItem key={slot.value} value={slot.value}>
                                            {slot.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <Label htmlFor="help-reason" className="text-sm font-semibold">
                                במה אתה צריך עזרה? <span className="text-slate-400 font-normal">(לא חובה)</span>
                            </Label>
                            <Textarea
                                id="help-reason"
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder="ספר בקצרה במה אתה צריך עזרה..."
                                className="mt-1 min-h-[100px]"
                                rows={4}
                            />
                        </div>

                        <div className="flex gap-3 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                                disabled={isSubmitting}
                                className="flex-1"
                            >
                                ביטול
                            </Button>
                            <Button
                                type="submit"
                                disabled={isSubmitting}
                                className="flex-1 bg-teal-600 hover:bg-teal-700 text-white"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 ml-2 animate-spin" />
                                        שולח...
                                    </>
                                ) : (
                                    'שלח בקשה'
                                )}
                            </Button>
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}