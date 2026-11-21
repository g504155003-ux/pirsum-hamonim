import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

function generateVerificationEmailHtml(verificationUrl) {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="he">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>אימות הרשמה לניוזלטר - מ׳חדש</title>
</head>
<body style="margin: 0; padding: 20px; background-color: #fffbeb; font-family: Arial, sans-serif;">
    <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
        
        <div style="background: #fbc403; padding: 32px 24px; text-align: center;">
            <div style="font-size:30px;font-weight:900;color:#11457a;letter-spacing:0.5px;font-family:'Assistant','Heebo',Arial,sans-serif;">מ׳חדש<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#4fbf26;margin-right:3px;vertical-align:top;"></span></div>
            <div style="color: #11457a; font-size: 14px; margin-top: 6px;">ניוזלטר מבצעים</div>
        </div>
        
        <div style="padding: 40px 32px; text-align: right; direction: rtl; color: #334155; font-size: 16px; line-height: 1.7;">
            
            <div style="background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border: 2px solid #86efac; border-radius: 12px; padding: 20px 24px; margin-bottom: 28px; text-align: center;">
                <div style="font-size: 36px; margin-bottom: 8px;">🎉</div>
                <h2 style="color: #166534; font-size: 20px; font-weight: 800; margin: 0 0 8px 0;">ברוכים הבאים לניוזלטר המבצעים!</h2>
                <p style="color: #16a34a; font-size: 15px; margin: 0; font-weight: 500;">רגע אחד לפני שממשיכים — נאמת את כתובת המייל שלך</p>
            </div>
            
            <p style="color: #475569; margin: 0 0 16px 0;">שלום,</p>
            <p style="color: #475569; margin: 0 0 16px 0;">
                נרשמת לניוזלטר המבצעים של מ׳חדש — מעולה!
                <br><br>
                כדי לוודא שזו כתובת המייל שלך ושהמיילים שלנו לא יגיעו לספאם, אנא לחץ על הכפתור למטה:
            </p>
            
            <div style="text-align: center; margin: 32px 0;">
                <a href="${verificationUrl}" 
                   style="display: inline-block; background: linear-gradient(135deg, #11457a 0%, #11457a 100%); color: white; text-decoration: none; padding: 16px 40px; border-radius: 12px; font-size: 18px; font-weight: 800; box-shadow: 0 4px 15px rgba(17, 69, 122, 0.4);">
                    ✅ אני מאמת את המייל שלי
                </a>
            </div>
            
            <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 16px 20px; margin-top: 24px;">
                <p style="color: #92400e; font-size: 14px; margin: 0; font-weight: 600;">⚠️ לא קיבלת את המייל?</p>
                <p style="color: #b45309; font-size: 13px; margin: 6px 0 0 0; line-height: 1.6;">
                    לפעמים מיילים חשובים מגיעים בטעות לתיקיית הספאם. בדוק שם — וסמן אותנו כ"לא ספאם".
                </p>
            </div>
            
            <p style="color: #94a3b8; font-size: 13px; margin-top: 28px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
                הקישור תקף למשך 24 שעות. אם לא ביצעת בקשה זו, אפשר להתעלם ממייל זה.
            </p>
        </div>
        
        <div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0;">© ${new Date().getFullYear()} מ׳חדש. כל הזכויות שמורות.</p>
        </div>
    </div>
</body>
</html>`;
}

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const { subscription_type, email, whatsapp } = await req.json();

        if (!subscription_type) {
            return Response.json({ error: 'Missing subscription_type' }, { status: 400 });
        }

        if (subscription_type === 'whatsapp') {
            if (!whatsapp) return Response.json({ error: 'Missing whatsapp number' }, { status: 400 });

            // בדוק אם כבר קיים מנוי עם מספר זה
            const existing = await base44.asServiceRole.entities.NewsletterSubscriber.filter({ whatsapp, subscription_type: 'whatsapp' });
            if (existing && existing.length > 0) {
                return Response.json({ success: true, already_exists: true });
            }

            await base44.asServiceRole.entities.NewsletterSubscriber.create({
                subscription_type: 'whatsapp',
                whatsapp,
                is_verified: true,
                is_active: true,
            });

            // שלח מייל התראה למנהלים
            await notifyAdmins(base44, 'whatsapp', null, whatsapp);

            return Response.json({ success: true });
        }

        // email subscription
        if (!email) return Response.json({ error: 'Missing email' }, { status: 400 });

        // בדוק אם כבר קיים מנוי מאומת עם מייל זה
        const existing = await base44.asServiceRole.entities.NewsletterSubscriber.filter({ email, subscription_type: 'email' });
        if (existing && existing.length > 0) {
            const verified = existing.find(s => s.is_verified && s.is_active);
            if (verified) return Response.json({ success: true, already_exists: true });
        }

        const token = crypto.randomUUID();
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

        // מחק ישנים לא מאומתים עם אותו מייל
        for (const old of (existing || [])) {
            await base44.asServiceRole.entities.NewsletterSubscriber.delete(old.id);
        }

        // צור מנוי חדש ממתין לאימות
        await base44.asServiceRole.entities.NewsletterSubscriber.create({
            subscription_type: 'email',
            email,
            is_verified: false,
            is_active: false,
            verification_token: token,
            verification_expires: expiresAt,
        });

        const appUrl = Deno.env.get('APP_BASE_URL') || 'https://pirsum-hamonim.com';
        const verificationUrl = `${appUrl}/verify-newsletter?token=${token}&email=${encodeURIComponent(email)}`;
        const html = generateVerificationEmailHtml(verificationUrl);

        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
        if (!RESEND_API_KEY) return Response.json({ error: 'RESEND_API_KEY not configured' }, { status: 500 });

        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                from: 'מ׳חדש <info@pirsum-hamonim.com>',
                to: [email],
                subject: '✅ אמת את הרשמתך לניוזלטר המבצעים - מ׳חדש',
                html,
            }),
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            return Response.json({ error: 'Failed to send email', details: err }, { status: 500 });
        }

        // שלח מייל התראה למנהלים
        await notifyAdmins(base44, 'email', email, null);

        return Response.json({ success: true, verification_sent: true });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});

async function notifyAdmins(base44, type, email, whatsapp) {
    try {
        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
        if (!RESEND_API_KEY) return;

        // קבל כתובות מנהלים
        const recipients = await base44.asServiceRole.entities.AdminNotificationRecipient.filter({ is_active: true });
        const adminEmails = (recipients || []).map(r => r.email).filter(Boolean);
        if (adminEmails.length === 0) {
            adminEmails.push('g504155003@gmail.com', 'chevije.ga@gmail.com');
        }

        const contact = type === 'email' ? `מייל: ${email}` : `וואטסאפ: ${whatsapp}`;
        const subject = `📬 מנוי חדש לניוזלטר - ${type === 'email' ? 'מייל' : 'וואטסאפ'}`;
        const html = `<div dir="rtl" style="font-family:Arial,sans-serif;padding:20px;">
            <h2 style="color:#0f172a;">מנוי חדש לניוזלטר המבצעים! 🎉</h2>
            <p><strong>סוג הרשמה:</strong> ${type === 'email' ? 'מייל' : 'וואטסאפ'}</p>
            <p><strong>פרטי קשר:</strong> ${contact}</p>
            <p style="color:#64748b;font-size:13px;">התקבל ב: ${new Date().toLocaleString('he-IL')}</p>
        </div>`;

        await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                from: 'מ׳חדש <info@pirsum-hamonim.com>',
                to: adminEmails,
                subject,
                html,
            }),
        });
    } catch (e) {
        console.error('Failed to notify admins:', e);
    }
}