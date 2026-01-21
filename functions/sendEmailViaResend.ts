import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

/**
 * פונקציה לעיצוב המייל - מותאמת לצבעי המותג מהתמונה
 */
function generateEmailTemplate(content, unsubscribeUrl, subject) {
    // --- הגדרת צבעים מתוך התמונה ---
    const brandDarkBlue = '#0f172a'; // כחול כהה מאוד (כמעט שחור) - לכותרות ומסגרת
    const brandTeal = '#14b8a6';     // טורקיז/מנטה - להדגשות וקישורים
    const backgroundColor = '#f3f4f6'; // אפור בהיר לרקע הכללי
    
    return `
    <!DOCTYPE html>
    <html lang="he" dir="rtl">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Assistant:wght@200;300;400;600;700;800&display=swap" rel="stylesheet">
        <style>
            body { margin: 0; padding: 0; background-color: ${backgroundColor}; font-family: 'Assistant', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; }
            /* עיצוב קישורים בצבע הטורקיז */
            a { color: ${brandTeal}; text-decoration: none; font-weight: 700; }
            a:hover { text-decoration: underline; color: #0d9488; }
            
            .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
            .content { line-height: 1.6; color: #334155; font-family: 'Assistant', sans-serif; }
            h1, h2, h3, h4, h5, h6 { font-family: 'Assistant', sans-serif; font-weight: 800; }
            
            /* התאמות למובייל */
            @media only screen and (max-width: 600px) {
                .container { width: 100% !important; }
                .body-padding { padding: 20px !important; }
                h1 { font-size: 24px !important; }
            }
        </style>
    </head>
    <body style="margin: 0; padding: 0; background-color: ${backgroundColor};">
        
        <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
                <td align="center" style="padding: 40px 0;">
                    
                    <table border="0" cellpadding="0" cellspacing="0" width="600" class="container" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);">
                        
                        <tr>
                            <td align="center" style="background-color: ${brandDarkBlue}; padding: 35px 0; border-bottom: 4px solid ${brandTeal};">
                                <h1 style="color: #ffffff; margin: 0; font-size: 26px; font-weight: 700; letter-spacing: 0.5px;">פרסום המונים</h1>
                                <p style="color: ${brandTeal}; margin: 5px 0 0 0; font-size: 14px; font-weight: 500;">כל בעלי המקצוע של הקהילה במקום אחד</p>
                            </td>
                        </tr>

                        <tr>
                            <td class="body-padding" style="padding: 40px; text-align: right; direction: rtl;">
                                <div class="content" style="font-size: 16px; color: #1e293b;">
                                    ${content}
                                </div>
                            </td>
                        </tr>

                        <tr>
                            <td style="background-color: #f8fafc; padding: 25px; text-align: center; border-top: 1px solid #e2e8f0;">
                                <p style="margin: 0; font-size: 14px; color: #64748b;">
                                    הודעה זו נשלחה מאת מערכת פרסום המונים.
                                </p>
                                <p style="margin-top: 12px; font-size: 14px;">
                                    <a href="${unsubscribeUrl}" style="color: ${brandTeal};">הסרה מרשימת התפוצה</a>
                                </p>
                            </td>
                        </tr>
                    </table>

                    <p style="text-align: center; margin-top: 20px; font-size: 12px; color: #94a3b8;">
                        &copy; ${new Date().getFullYear()} פרסום המונים - לעסקים חרדיים.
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
        
        const { to, subject, html, from_name = 'פרסום המונים', reply_to } = await req.json();
        
        if (!to || !subject || !html) {
            return Response.json(
                { error: 'Missing required parameters: to, subject, html' }, 
                { status: 400 }
            );
        }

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
        
        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
        
        if (!RESEND_API_KEY) {
            return Response.json(
                { error: 'RESEND_API_KEY is not configured in app secrets' }, 
                { status: 500 }
            );
        }

        const unsubscribeUrl = `https://pirsum-hamonim.com/unsubscribe?email=${encodeURIComponent(to)}`;
        
        // יצירת ה-HTML המעוצב עם הצבעים החדשים
        const styledHtml = generateEmailTemplate(html, unsubscribeUrl, subject);

        const emailData = {
            from: `${from_name} <info@pirsum-hamonim.com>`,
            to: [to],
            subject: subject,
            html: styledHtml, 
            reply_to: [reply_to || 'info@pirsum-hamonim.com']
        };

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
                    details: errorData
                }, 
                { status: response.status }
            );
        }

        const data = await response.json();
        const emailId = data.id;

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