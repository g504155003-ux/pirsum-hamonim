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

        // תמיד שולחים למייל שאיתו בעל העסק פתח חשבון
        const recipientEmail = business.created_by;

        console.log('=== Admin sending email ===');
        console.log('Sending email to (created_by):', recipientEmail);
        console.log('Subject:', subject);

        const body = `
            <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; color: #334155;">
                <h2 style="color: #0f172a; border-bottom: 2px solid #0d9488; padding-bottom: 10px;">הודעה ממנהל אתר 'פרסום המונים'</h2>
                <p>שלום, התקבלה הודעה ממנהל האתר בנוגע לעסק שלך, <strong>${business.name}</strong>.</p>
                
                <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 20px; border-radius: 12px; margin: 20px 0;">
                    <p style="margin-top: 0;"><strong>נושא:</strong> ${subject}</p>
                    <p><strong>תוכן ההודעה:</strong></p>
                    <div style="background-color: white; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; color: #0f172a;">
                        ${message.replace(/\n/g, '<br>')}
                    </div>
                </div>
                
                <div style="background: #0f172a; padding: 20px; border-radius: 12px; margin: 30px 0; color: white;">
                    <h3 style="color: white; margin-top: 0; display: flex; align-items: center; gap: 10px;">
                        <span style="font-size: 24px;">🚀</span>
                        <span>מה זה „פרסום המונים"?</span>
                    </h3>
                    <p style="color: #cbd5e1; line-height: 1.8; margin: 15px 0;">
                        „פרסום המונים" הוא אתר לפרסום עסקים ונותני שירות לציבור החרדי, המבוסס על פרסום הדדי בין בעלי עסקים.<br>
                        כל עסק שמצטרף – נהנה מחשיפה רחבה יותר, בזכות כך שכולם מפרסמים יחד אחד את השני.
                    </p>
                </div>
                
                <div style="background-color: #f0fdfa; padding: 20px; border-radius: 12px; border: 1px solid #0d9488; margin: 20px 0;">
                    <h3 style="color: #0f766e; margin-top: 0;">💡 איך זה עובד?</h3>
                    <ul style="list-style: none; padding: 0; margin: 0;">
                        <li style="margin: 12px 0; display: flex; align-items: start; gap: 10px;">
                            <span style="color: #0d9488; font-size: 20px; line-height: 1; font-weight: bold;">✓</span>
                            <span style="line-height: 1.6; color: #0f766e;">אתם מפרסמים את העסק שלכם באתר „פרסום המונים".</span>
                        </li>
                        <li style="margin: 12px 0; display: flex; align-items: start; gap: 10px;">
                            <span style="color: #0d9488; font-size: 20px; line-height: 1; font-weight: bold;">✓</span>
                            <span style="line-height: 1.6; color: #0f766e;">דרך מערכת האתר אתם שולחים פעם בחודש מייל פרסומי על העסק שלכם ועל המיזם ל־7 אנשי קשר.</span>
                        </li>
                        <li style="margin: 12px 0; display: flex; align-items: start; gap: 10px;">
                            <span style="color: #0d9488; font-size: 20px; line-height: 1; font-weight: bold;">✓</span>
                            <span style="line-height: 1.6; color: #0f766e;">כך נוצר מעגל מתמשך של בעלי עסקים שמפרסמים יחד זה את זה.</span>
                        </li>
                    </ul>
                    <p style="margin-top: 20px; font-weight: bold; color: #0f172a; line-height: 1.6;">
                        השיטה הזו מאפשרת להגיע לקהלים חדשים, בלי תקציבי פרסום גבוהים, ומחזקת את הקהילה העסקית ונותני השירות לציבור החרדי.
                    </p>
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
            <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? <Loader2 className="animate-spin" /> : 'שלח הודעה'}
            </Button>
        </form>
    );
}