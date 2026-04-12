import { createClient } from 'npm:@base44/sdk@0.8.23';

// --- עיצוב וצבעים (מותאם לאתר) ---
const COLORS = {
    primary: "#0f172a",
    accent: "#14b8a6",
    bg: "#f8fafc",
    card: "#ffffff",
    text: "#334155",
};

const STYLES = {
    container: `max-width: 600px; margin: 0 auto; background-color: ${COLORS.card}; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); font-family: 'Heebo', 'Assistant', Arial, sans-serif;`,
    header: `background-color: ${COLORS.primary}; padding: 20px; text-align: center;`,
    logo: `color: white; font-size: 24px; font-weight: 800; text-decoration: none; letter-spacing: 1px;`,
    body: `padding: 40px 30px; text-align: right; direction: rtl; color: ${COLORS.text}; font-size: 16px; line-height: 1.6;`,
    footer: `background-color: ${COLORS.bg}; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;`,
    unsubscribe: `color: ${COLORS.accent}; text-decoration: none; font-weight: 600;`
};

function generateEmailTemplate(content, unsubscribeUrl, subject) {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="he">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${subject}</title>
</head>
<body style="margin: 0; padding: 20px; background-color: #f1f5f9; font-family: 'Heebo', 'Assistant', Arial, sans-serif;">
    <div style="${STYLES.container}">
        <div style="${STYLES.header}">
            <div style="${STYLES.logo}">פרסום המונים</div>
        </div>
        
        <div style="${STYLES.body}">
            ${content}
        </div>
        
        <div style="${STYLES.footer}">
            <p style="margin: 0;">הודעה זו נשלחה באופן אוטומטי ממערכת פרסום המונים</p>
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
        // Build client manually — avoids createClientFromRequest parsing the truncated
        // host header sent by EventBridge automations ("-49282e0d.base44.app")
        const appId = Deno.env.get('BASE44_APP_ID');
        const serviceAuthHeader = req.headers.get('base44-service-authorization') || '';
        const serviceToken = serviceAuthHeader.replace('Bearer ', '').trim();
        const base44 = createClient({
            appId,
            apiUrl: 'https://app.base44.com',
            ...(serviceToken ? { serviceToken } : {}),
        });
        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
        
        const now = new Date();
        
        // מצא כל העסקים עם תמונה זמנית שפגה תוקף (מביא את כולם ומסנן - אופטימיזציה עתידית: סינון בצד השרת)
        const allBusinesses = await base44.asServiceRole.entities.Business.list({ limit: 1000 }); 
        const expiredBusinesses = allBusinesses.filter(business => 
            business.temporary_image_url && 
            business.temporary_image_expiry_date && 
            new Date(business.temporary_image_expiry_date) <= now
        );
        
        let notificationsSent = 0;
        let imagesCleared = 0;
        
        // עיבוד ב-Batches כדי למנוע עומס (TIME_LIMIT)
        const BATCH_SIZE = 5;
        for (let i = 0; i < expiredBusinesses.length; i += BATCH_SIZE) {
            const batch = expiredBusinesses.slice(i, i + BATCH_SIZE);
            
            await Promise.all(batch.map(async (business) => {
                // בדוק אם כבר נשלחה התראה ב-24 שעות האחרונות
                const lastNotification = business.temporary_image_last_notification_sent 
                    ? new Date(business.temporary_image_last_notification_sent) 
                    : null;
                
                const shouldSendNotification = !lastNotification || 
                    (now - lastNotification) > (24 * 60 * 60 * 1000);
                
                if (shouldSendNotification && business.created_by) {
                    try {
                        const to = business.created_by;
                        
                        // בדיקת הסרה מרשימת תפוצה
                        const unsubscribed = await base44.asServiceRole.entities.UnsubscribeList.filter({ email: to });
                        
                        if (unsubscribed.length === 0 && RESEND_API_KEY) {
                            const subject = `⏰ התמונה הזמנית של העסק "${business.name}" הסתיימה`;
                            const htmlContent = `
                                <h1 style="color: #f59e0b; font-size: 28px; font-weight: 800; margin: 0 0 16px 0;">תזכורת: תוקף התמונה פג</h1>
                                <p>שלום,</p>
                                <p>התמונה הזמנית של העסק שלך <strong>"${business.name}"</strong> הגיעה לתאריך התפוגה ולא מוצגת יותר בדף העסק.</p>
                                
                                <div style="padding: 20px; border-radius: 12px; margin: 24px 0; border-right: 4px solid #f59e0b; background-color: #fffbeb;">
                                    <h3 style="color: #92400e; margin: 0 0 5px 0;">רוצה להמשיך להציג את המבצע?</h3>
                                    <p style="color: #78350f; margin: 0;">התמונה נשמרה בטופס העסק שלך ותוכל להפעיל אותה שוב או להעלות תמונה חדשה.</p>
                                </div>
                                
                                <h3 style="color: #0f172a; margin-top: 24px;">מה אפשר לעשות?</h3>
                                <ul style="line-height: 1.8; color: #334155;">
                                    <li>להפעיל שוב את אותה תמונה עם תקופה חדשה</li>
                                    <li>להעלות תמונה חדשה למבצע אחר</li>
                                    <li>להחליף את התמונה בתמונה מעודכנת</li>
                                </ul>
                                
                                <div style="text-align: center; margin: 30px 0;">
                                    <a href="https://pirsum-hamonim.com/Dashboard" style="display: inline-block; background-color: #14b8a6; color: white; padding: 14px 32px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 18px; box-shadow: 0 4px 10px rgba(20, 184, 166, 0.3); transition: all 0.3s ease;">
                                        עדכן תמונה זמנית
                                    </a>
                                </div>
                            `;

                            const unsubscribeUrl = `https://pirsum-hamonim.com/unsubscribe?email=${encodeURIComponent(to)}`;
                            const styledHtml = generateEmailTemplate(htmlContent, unsubscribeUrl, subject);

                            // שליחת המייל ישירות מול Resend
                            const emailData = {
                                from: `פרסום המונים <info@pirsum-hamonim.com>`,
                                to: [to],
                                subject: subject,
                                html: styledHtml,
                                reply_to: ['info@pirsum-hamonim.com']
                            };

                            const response = await fetch('https://api.resend.com/emails', {
                                method: 'POST',
                                headers: {
                                    'Authorization': `Bearer ${RESEND_API_KEY}`,
                                    'Content-Type': 'application/json'
                                },
                                body: JSON.stringify(emailData)
                            });

                            if (response.ok) {
                                // עדכן שההתראה נשלחה
                                await base44.asServiceRole.entities.Business.update(business.id, {
                                    temporary_image_last_notification_sent: now.toISOString()
                                });
                                notificationsSent++;
                            } else {
                                const errorText = await response.text();
                                console.error(`Failed to send email to ${to}: ${response.status} ${errorText}`);
                            }
                        }
                    } catch (emailError) {
                        console.error(`Failed to send notification for business ${business.id}:`, emailError);
                    }
                }
                
                // הסר את התמונה הזמנית מהצגה (אבל שמור את ה-URL לשימוש עתידי)
                // רק אם עברו יותר מ-3 ימים מתאריך התפוגה
                const daysSinceExpiry = (now - new Date(business.temporary_image_expiry_date)) / (1000 * 60 * 60 * 24);
                if (daysSinceExpiry > 3) {
                    await base44.asServiceRole.entities.Business.update(business.id, {
                        temporary_image_expiry_date: null
                    });
                    imagesCleared++;
                }
            }));
        }
        
        return Response.json({
            success: true,
            expiredBusinesses: expiredBusinesses.length,
            notificationsSent,
            imagesCleared
        });
        
    } catch (error) {
        console.error('Error in checkExpiredTemporaryImages:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});