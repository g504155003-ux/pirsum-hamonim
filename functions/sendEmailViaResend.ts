import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

/**
 * פונקציה לעיצוב המייל - עוטפת את התוכן בתבנית מקצועית
 */
function generateEmailTemplate(content, unsubscribeUrl, subject) {
    // צבעי המותג
    const primaryColor = '#8b5cf6';
    const backgroundColor = '#f3f4f6';
    
    return `
    <!DOCTYPE html>
    <html lang="he" dir="rtl">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
        <style>
            body { margin: 0; padding: 0; background-color: ${backgroundColor}; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; }
            a { color: ${primaryColor}; text-decoration: none; }
            a:hover { text-decoration: underline; }
            .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
            .content { line-height: 1.6; color: #374151; }
            /* התאמות למובייל */
            @media only screen and (max-width: 600px) {
                .container { width: 100% !important; }
                .body-padding { padding: 20px !important; }
            }
        </style>
    </head>
    <body style="margin: 0; padding: 0; background-color: ${backgroundColor};">
        
        <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
                <td align="center" style="padding: 40px 0;">
                    
                    <table border="0" cellpadding="0" cellspacing="0" width="600" class="container" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                        
                        <tr>
                            <td align="center" style="background-color: ${primaryColor}; padding: 30px 0;">
                                <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: bold;">פרסום המונים</h1>
                                </td>
                        </tr>

                        <tr>
                            <td class="body-padding" style="padding: 40px; text-align: right; direction: rtl;">
                                <div class="content" style="font-size: 16px; color: #333333;">
                                    ${content}
                                </div>
                            </td>
                        </tr>

                        <tr>
                            <td style="background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
                                <p style="margin: 0; font-size: 14px; color: #6b7280;">
                                    הודעה זו נשלחה מאת מערכת פרסום המונים - לעסקים חרדיים.
                                </p>
                                <p style="margin-top: 10px; font-size: 14px;">
                                    לא מעוניין לקבל יותר מיילים? 
                                    <a href="${unsubscribeUrl}" style="color: ${primaryColor}; font-weight: bold;">לחץ כאן להסרה</a>
                                </p>
                            </td>
                        </tr>
                    </table>

                    <p style="text-align: center; margin-top: 20px; font-size: 12px; color: #9ca3af;">
                        &copy; ${new Date().getFullYear()} כל הזכויות שמורות.
                    </p>
                </td>
            </tr>
        </table>
    </body>
    </html>
    `;
}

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
        const unsubscribeUrl = `https://pirsum-hamonim.com/unsubscribe?email=${encodeURIComponent(to)}`;
        
        // --- השינוי המרכזי כאן: שימוש בפונקציית העיצוב ---
        const styledHtml = generateEmailTemplate(html, unsubscribeUrl, subject);

        // הכנת גוף הבקשה
        const emailData = {
            from: `${from_name} <info@pirsum-hamonim.com>`,
            to: [to],
            subject: subject,
            html: styledHtml, // שימוש ב-HTML המעוצב
            reply_to: [reply_to || 'info@pirsum-hamonim.com']
        };

        // שליחת המייל דרך Resend API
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

        // אופטימיזציה: אין צורך לחכות לסטטוס ב-Resend מיידית (זה כמעט תמיד יהיה "sent" בשניות הראשונות)
        // אבל שמרתי על הלוגיקה שלך אם זה מה שאתה מעדיף:
        await new Promise(resolve => setTimeout(resolve, 2000));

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
            emailStatus = statusData.last_event || 'sent';
        }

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
