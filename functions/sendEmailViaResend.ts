import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // קבלת הפרמטרים מה-body של הבקשה
        const { to, subject, html, from_name = 'פרסום המונים', reply_to } = await req.json();
        
        // בדיקה שהפרמטרים החובה נשלחו
        if (!to || !subject || !html) {
            return Response.json(
                { error: 'Missing required parameters: to, subject, html' }, 
                { status: 400 }
            );
        }

        // בדיקה אם המייל ברשימת ביטול ההרשמה
        const unsubscribed = await base44.asServiceRole.entities.UnsubscribeList.filter({ email: to });
        if (unsubscribed.length > 0) {
            return Response.json({
                success: false,
                status: 'unsubscribed',
                messageId: null,
                to: to,
                error: 'Email address has unsubscribed'
            });
        }
        
        // שליפת ה-API Key מה-secrets
        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
        
        if (!RESEND_API_KEY) {
            return Response.json(
                { error: 'RESEND_API_KEY is not configured in app secrets' }, 
                { status: 500 }
            );
        }

        // יצירת קישור ביטול הרשמה
        const unsubscribeUrl = `https://app.base44.com/pirsum-hamonim/unsubscribe?email=${encodeURIComponent(to)}`;
        
        // הוספת קישור ביטול הרשמה לתחתית המייל
        const htmlWithUnsubscribe = `
            ${html}
            <div dir="rtl" style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; font-size: 12px; color: #6b7280;">
                <p>מעוניין לבטל את ההרשמה? <a href="${unsubscribeUrl}" style="color: #8b5cf6; text-decoration: underline;">לחץ כאן</a></p>
                <p style="margin-top: 8px;">פרסום המונים - לעסקים חרדיים</p>
            </div>
        `;

        // הכנת גוף הבקשה
        const emailData = {
            from: `${from_name} <info@pirsum-hamonim.com>`,
            to: [to],
            subject: subject,
            html: htmlWithUnsubscribe,
            reply_to: [reply_to || 'info@pirsum-hamonim.com']
        };

        // שליחת המייל דרך Resend API עם הדומיין המאומת
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${RESEND_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(emailData)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error('Resend API error:', errorData);
            
            // בדיקה אם זה bounced או validation error
            if (errorData.name === 'validation_error' || response.status === 422) {
                return Response.json({
                    success: false,
                    status: 'bounced',
                    messageId: null,
                    to: to,
                    error: errorData.message || 'Invalid email address'
                });
            }
            
            return Response.json(
                { 
                    success: false,
                    status: 'error',
                    error: `Resend API error: ${response.status}`,
                    details: errorData,
                    to: to
                }, 
                { status: response.status }
            );
        }

        const data = await response.json();
        const emailId = data.id;

        // המתנה קצרה לקבלת סטטוס
        await new Promise(resolve => setTimeout(resolve, 2000));

        // בדיקת סטטוס המייל
        const statusResponse = await fetch(`https://api.resend.com/emails/${emailId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${RESEND_API_KEY}`,
                'Content-Type': 'application/json'
            }
        });

        let emailStatus = 'sent';
        
        if (statusResponse.ok) {
            const statusData = await statusResponse.json();
            // last_event יכול להיות: sent, delivered, bounced, complained, etc.
            emailStatus = statusData.last_event || 'sent';
        }

        // bounced או complained נחשבים ככישלון
        const isBounced = emailStatus === 'bounced' || emailStatus === 'complained';

        return Response.json({
            success: !isBounced,
            status: isBounced ? 'bounced' : 'delivered',
            messageId: emailId,
            to: to,
            lastEvent: emailStatus
        });

    } catch (error) {
        console.error('Failed to send email via Resend:', error);
        return Response.json(
            { 
                success: false,
                status: 'error',
                error: error.message || 'Failed to send email' 
            }, 
            { status: 500 }
        );
    }
});