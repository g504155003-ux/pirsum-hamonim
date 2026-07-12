import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { sendEmailViaResend } from '@/functions/sendEmailViaResend';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2, Send } from 'lucide-react';

export default function AdminMessageForm({ business, onSent }) {
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [status, setStatus] = useState({ type: '', message: '' });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setStatus({ type: '', message: '' });

        // עדיפות ל-owner_email (שהוזן ידנית בעת יצירת העסק), עם נפילה ל-created_by
        const recipientEmail = business.owner_email || business.created_by;

        console.log('=== Admin sending email ===');
        console.log('Sending email to (created_by):', recipientEmail);
        console.log('Subject:', subject);

        const body = `
            <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right;">
                <h2>הודעה ממנהל אתר 'פרסום המונים'</h2>
                <p>שלום, התקבלה הודעה ממנהל האתר בנוגע לעסק שלך, <strong>${business.name}</strong>.</p>
                <hr>
                <p><strong>נושא:</strong> ${subject}</p>
                <p><strong>תוכן ההודעה:</strong></p>
                <div style="background-color: #f8f8f8; border: 1px solid #ddd; padding: 10px; border-radius: 5px;">
                    ${message.replace(/\n/g, '<br>')}
                </div>
                

            </div>
        `;

        try {
            console.log('מתחיל שליחת מייל דרך sendEmailViaResend...');
            const result = await sendEmailViaResend({
                to: recipientEmail,
                subject: `הודעה ממנהל האתר: ${subject}`,
                html: body,
                from_name: 'מנהל - פרסום המונים',
                reply_to: 'info@pirsum-hamonim.com'
            });
            
            // שמירת רשומת AdminEmail לצורך מעקב פתיחות
            try {
                await base44.entities.AdminEmail.create({
                    business_id: business.id,
                    business_name: business.name,
                    to_email: recipientEmail,
                    subject: `הודעה ממנהל האתר: ${subject}`,
                    email_type: 'message',
                    resend_email_id: result?.data?.messageId || null,
                    html_body: body,
                    from_name: 'מנהל - פרסום המונים',
                    reply_to: 'info@pirsum-hamonim.com',
                    sent_at: new Date().toISOString(),
                });
            } catch (e) { /* נכשל בשמירה - לא עוצר את הזרימה */ }

            console.log('✅ המייל נשלח בהצלחה! תוצאה:', result);
            setStatus({ type: 'success', message: `ההודעה נשלחה בהצלחה ל-${recipientEmail}` });
            setTimeout(() => {
                if (onSent) onSent();
            }, 1500);
        } catch (error) {
            console.error("❌ שגיאה בשליחת מייל - פרטים מלאים:", error);
            console.error("Error name:", error.name);
            console.error("Error message:", error.message);
            console.error("Error stack:", error.stack);
            setStatus({ type: 'error', message: `שגיאה: ${error.message || 'לא ניתן לשלוח את ההודעה'}` });
        } finally {
            setIsLoading(false);
            console.log('=== סיום תהליך שליחת מייל ===');
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4" dir="rtl">
            <div className="text-right">
                <Label htmlFor="subject">נושא</Label>
                <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} required />
            </div>
            <div className="text-right">
                <Label htmlFor="message">הודעה</Label>
                <Textarea id="message" value={message} onChange={(e) => setMessage(e.target.value)} required rows={5} />
            </div>
            {status.message && (
                <p className={`text-sm ${status.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>{status.message}</p>
            )}
            <Button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 rounded-xl" disabled={isLoading}>
                {isLoading ? <Loader2 className="animate-spin" /> : 'שלח הודעה'}
            </Button>
        </form>
    );
}