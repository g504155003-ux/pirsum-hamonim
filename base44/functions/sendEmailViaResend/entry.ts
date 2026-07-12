import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

/**
 * פונקציה לעיצוב המייל - מותאמת לצבעי המותג מהתמונה
 */
// --- עיצוב וצבעים (מותאם לאתר) ---
const COLORS = {
    primary: "#0f172a", // כחול כהה (כותרות ורקעים)
    accent: "#14b8a6",  // טורקיז (כפתורים והדגשות)
    accentHover: "#0d9488",
    bg: "#f8fafc",      // רקע כללי בהיר
    card: "#ffffff",    // רקע כרטיס
    text: "#334155",    // טקסט רגיל
    warning: "#f59e0b", // צהוב אזהרה
    danger: "#ef4444",  // אדום שגיאה
    gold: "#fbbf24"     // זהב (פרימיום)
};

const STYLES = {
    container: `max-width: 600px; margin: 0 auto; background-color: ${COLORS.card}; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); font-family: 'Heebo', 'Assistant', Arial, sans-serif;`,
    header: `background: linear-gradient(to bottom right, #1a1a1a, #000000); padding: 30px 20px; text-align: center;`,
    logo: `color: white; font-size: 24px; font-weight: 800; text-decoration: none; letter-spacing: 1px;`,
    body: `padding: 40px 30px; text-align: right; direction: rtl; color: ${COLORS.text}; font-size: 16px; line-height: 1.6;`,
    footer: `background-color: ${COLORS.bg}; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;`,
    unsubscribe: `color: ${COLORS.accent}; text-decoration: none; font-weight: 600;`
};

function generateEmailTemplate(content, unsubscribeUrl, subject, hideAutomatedMessage) {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="he">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${subject}</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Assistant:wght@400;600;700;800&family=Heebo:wght@400;500;700;900&display=swap');
        body { margin: 0; padding: 0; background-color: #f1f5f9; font-family: 'Heebo', 'Assistant', Arial, sans-serif; }
        div, p, a, h1, h2, h3, h4, h5, h6, span { font-family: 'Heebo', 'Assistant', Arial, sans-serif; }
        a:hover { opacity: 0.9; }
    </style>
</head>
<body style="margin: 0; padding: 20px; background-color: #f1f5f9; font-family: 'Heebo', 'Assistant', Arial, sans-serif;">
    <div style="${STYLES.container}">
        <div style="${STYLES.header}">
            <div style="${STYLES.logo}">פרסום המונים</div>
            <div style="color: #cbd5e1; font-size: 14px; margin-top: 8px; letter-spacing: 0.5px;">אתר לפרסום עסקים ובעלי מקצוע למגזר החרדי</div>
        </div>
        
        <div style="${STYLES.body}">
            ${content}
        </div>
        
        <div style="${STYLES.footer}">
            ${!hideAutomatedMessage ? `<p style="margin: 0;">הודעה זו נשלחה ממערכת פרסום המונים</p>` : ''}
            <p style="margin: 10px 0;">
                <a href="${unsubscribeUrl}" style="${STYLES.unsubscribe}">הסרה מרשימת התפוצה</a>
            </p>
            <p style="margin: 5px 0 0 0;">© ${new Date().getFullYear()} כל הזכויות שמורות לקהילת העסקים</p>
        </div>
    </div>
</body>
</html>
    `;
}

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        const { to: rawTo, subject, html, from_name = 'פרסום המונים', business_email: rawBusinessEmail, reply_to: rawReplyTo, hide_automated_message, raw_html } = await req.json();
        
        // Strip Unicode bidi control characters (U+202A-202E, U+200E-200F, U+2066-2069)
        // These invisible chars sneak in from RTL inputs and cause Resend to reject the email
        const stripBidi = (str) => (typeof str === 'string') ? str.replace(/[\u202a\u202b\u202c\u202d\u202e\u200e\u200f\u2066\u2067\u2068\u2069]/g, '').trim() : str;
        
        const to = stripBidi(rawTo);
        const business_email = stripBidi(rawBusinessEmail);
        const reply_to = stripBidi(rawReplyTo);
        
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
        
        // אם raw_html=true - שלח את ה-HTML כמות שהוא (ללא תבנית)
        const styledHtml = raw_html ? html : generateEmailTemplate(html, unsubscribeUrl, subject, hide_automated_message);

        // אם יש מייל של בעל העסק - הצג אותו בשם השולח ועדכן את Reply-To
        const displayName = business_email
            ? `${from_name} (${business_email}) דרך פרסום המונים`
            : from_name;

        const replyToAddress = reply_to || business_email || 'info@pirsum-hamonim.com';

        // אוטומטית: כל מייל ל-g504155003@gmail.com יקבל עותק ל-chevijega@gmail.com
        const ccList = to === 'g504155003@gmail.com' ? ['chevijega@gmail.com'] : [];

        const emailData = {
            from: `${displayName} <info@pirsum-hamonim.com>`,
            to: [to],
            subject: subject,
            html: styledHtml, 
            reply_to: [replyToAddress],
            ...(ccList.length > 0 && { cc: ccList })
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

        return Response.json({
            success: true,
            status: emailStatus,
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