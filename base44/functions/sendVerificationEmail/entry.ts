import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const RESEND_API_KEY_ENV = 'RESEND_API_KEY';

function generateVerificationEmailHtml(businessName, verificationUrl) {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="he">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>אימות כתובת מייל - מ׳חדש</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;900&display=swap');
        body { margin: 0; padding: 0; background-color: #fffbeb; font-family: 'Heebo', Arial, sans-serif; }
    </style>
</head>
<body style="margin: 0; padding: 20px; background-color: #fffbeb;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
        
        <!-- Header -->
        <div style="background: #fbc403; padding: 32px 24px; text-align: center;">
            <div style="font-size:30px;font-weight:900;color:#11457a;letter-spacing:0.5px;font-family:'Assistant','Heebo',Arial,sans-serif;">מ׳חדש<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#4fbf26;margin-right:3px;vertical-align:top;"></span></div>
            <div style="color: #11457a; font-size: 14px; margin-top: 6px;">פלטפורמת פרסום וגילוי עסקים לציבור החרדי</div>
        </div>
        
        <!-- Body -->
        <div style="padding: 40px 32px; text-align: right; direction: rtl; color: #334155; font-size: 16px; line-height: 1.7; font-family: 'Heebo', Arial, sans-serif;">
            
            <div style="background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border: 2px solid #86efac; border-radius: 12px; padding: 20px 24px; margin-bottom: 28px; text-align: center;">
                <div style="font-size: 36px; margin-bottom: 8px;">✅</div>
                <h2 style="color: #166534; font-size: 20px; font-weight: 800; margin: 0 0 8px 0;">רגע אחד לפני שממשיכים!</h2>
                <p style="color: #16a34a; font-size: 15px; margin: 0; font-weight: 500;">אנחנו רוצים לוודא שהמייל הזה שייך לך</p>
            </div>
            
            <p style="color: #475569; margin: 0 0 12px 0;">שלום,</p>
            <p style="color: #475569; margin: 0 0 24px 0;">
                קיבלנו בקשה לרשום את העסק <strong style="color: #0f172a;">"${businessName}"</strong> בפלטפורמה שלנו.
                <br><br>
                כדי להבטיח שאתה אכן בעל כתובת המייל הזו, ושהמיילים אכן מגיעים אליך, אנא לחץ על הכפתור למטה:
            </p>
            
            <!-- CTA Button -->
            <div style="text-align: center; margin: 32px 0;">
                <div style="font-size: 40px; margin-bottom: 8px;">👇</div>
                <a href="${verificationUrl}" target="_blank" 
                   style="display: block; width: fit-content; margin: 0 auto; background: linear-gradient(135deg, #11457a 0%, #11457a 100%); color: white; text-decoration: none; padding: 20px 48px; border-radius: 12px; font-size: 22px; font-weight: 900; letter-spacing: 0.5px; box-shadow: 0 6px 20px rgba(17, 69, 122, 0.5); border: 3px solid #11457a;">
                    👆 לחץ כאן לאימות המייל
                </a>
                <p style="color: #94a3b8; font-size: 13px; margin: 16px 0 0 0; line-height: 1.6;">
                    אם הכפתור לא עובד, העתק את הקישור הבא והדבק אותו בדפדפן, או לחץ על הקישור:<br>
                    <a href="${verificationUrl}" target="_blank" style="color: #11457a; word-break: break-all; font-size: 12px;">${verificationUrl}</a>
                </p>
            </div>
            
            <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 16px 20px; margin-top: 24px;">
                <p style="color: #92400e; font-size: 14px; margin: 0; font-weight: 600;">
                    ⚠️ לא קיבלת את המייל?
                </p>
                <p style="color: #b45309; font-size: 13px; margin: 6px 0 0 0; line-height: 1.6;">
                    לפעמים מיילים חשובים מגיעים בטעות לתיקיית הספאם. בדוק שם — וסמן אותנו כ"לא ספאם" כדי שנמשיך להגיע אליך ישירות.
                </p>
            </div>
            
            <p style="color: #94a3b8; font-size: 13px; margin-top: 28px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
                הקישור תקף למשך 24 שעות. אם לא ביצעת בקשה זו, אפשר להתעלם ממייל זה.
            </p>
        </div>
        
        <!-- Footer -->
        <div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0;">© ${new Date().getFullYear()} מ׳חדש. כל הזכויות שמורות.</p>
        </div>
    </div>
</body>
</html>
    `;
}

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { businessId, businessName, email } = await req.json();

        if (!businessId || !businessName || !email) {
            return Response.json({ error: 'Missing required parameters' }, { status: 400 });
        }

        // יצירת טוקן אימות ייחודי
        const token = crypto.randomUUID();
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(); // 24 שעות

        // שמירת הטוקן על העסק
        await base44.asServiceRole.entities.Business.update(businessId, {
            email_verification_token: token,
            email_verification_expires: expiresAt,
            email_verified: false
        });

        const verificationUrl = `https://pirsum-hamonim.com/verify-email?token=${token}&businessId=${businessId}`;
        const html = generateVerificationEmailHtml(businessName, verificationUrl);

        const RESEND_API_KEY = Deno.env.get(RESEND_API_KEY_ENV);
        if (!RESEND_API_KEY) {
            return Response.json({ error: 'RESEND_API_KEY not configured' }, { status: 500 });
        }

        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${RESEND_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                from: 'מ׳חדש <info@pirsum-hamonim.com>',
                to: [email],
                subject: `✅ אמת את כתובת המייל שלך - מ׳חדש`,
                html: html
            })
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            return Response.json({ error: 'Failed to send email', details: err }, { status: 500 });
        }

        return Response.json({ success: true });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});