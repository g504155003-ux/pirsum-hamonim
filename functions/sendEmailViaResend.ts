import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const getEmailTemplate = (content, unsubscribeUrl, title = '') => {
    return `
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title || 'פרסום המונים'}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Assistant:wght@300;400;600;700;800&display=swap" rel="stylesheet">
    <style>
        body {
            font-family: 'Assistant', sans-serif;
            background-color: #f8fafc;
            margin: 0;
            padding: 0;
            direction: rtl;
            text-align: right;
            -webkit-font-smoothing: antialiased;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .logo {
            text-align: center;
            padding: 20px 0;
            margin-bottom: 20px;
        }
        .logo-text {
            font-size: 28px;
            font-weight: 900;
            color: #0f172a;
            text-decoration: none;
            letter-spacing: -1px;
        }
        .logo-dot {
            color: #0d9488;
            font-size: 32px;
        }
        .card {
            background-color: #ffffff;
            border-radius: 24px;
            box-shadow: 0 10px 40px -10px rgba(0,0,0,0.08);
            padding: 40px;
            overflow: hidden;
            border: 1px solid #e2e8f0;
        }
        .content {
            font-size: 16px;
            line-height: 1.7;
            color: #334155;
        }
        .content h1, .content h2, .content h3 {
            color: #0f172a;
            font-weight: 700;
            margin-top: 0;
        }
        .content p {
            margin-bottom: 16px;
        }
        .content a {
            color: #0d9488;
            font-weight: 600;
        }
        .footer {
            text-align: center;
            padding: 30px 20px;
            color: #64748b;
            font-size: 13px;
        }
        .footer a {
            color: #64748b;
            text-decoration: underline;
        }
        @media (max-width: 600px) {
            .container {
                padding: 10px;
            }
            .card {
                padding: 24px;
                border-radius: 16px;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="logo">
            <a href="https://pirsum-hamonim.com" class="logo-text">
                פרסום המונים<span class="logo-dot">.</span>
            </a>
        </div>
        
        <div class="card">
            <div class="content">
                ${content}
            </div>
        </div>
        
        <div class="footer">
            <p>© ${new Date().getFullYear()} פרסום המונים - לעסקים חרדיים.</p>
            <p>
                הודעה זו נשלחה באופן אוטומטי.
                <br>
                <a href="${unsubscribeUrl}">הסר מרשימת התפוצה</a>
            </p>
        </div>
    </div>
</body>
</html>
    `;
};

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
        
        // יצירת הטמפלט המעוצב
        const htmlWithTemplate = getEmailTemplate(html, unsubscribeUrl, subject);

        // הכנת גוף הבקשה
        const emailData = {
            from: `${from_name} <info@pirsum-hamonim.com>`,
            to: [to],
            subject: subject,
            html: htmlWithTemplate,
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