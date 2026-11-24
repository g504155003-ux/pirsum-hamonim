import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';
import { emailShell, kicker, h1, p, button, fallbackLink, notice, divider } from '../../shared/mchadashEmail.ts';

const RESEND_API_KEY_ENV = 'RESEND_API_KEY';

function generateVerificationEmailHtml(businessName, verificationUrl) {
    return emailShell({
        title: 'אימות כתובת מייל - מ׳חדש',
        preheader: 'רגע אחד לפני שממשיכים — נוודא שהמייל הזה שייך לך',
        body: [
            kicker('אימות כתובת מייל'),
            h1('רגע אחד לפני שממשיכים!'),
            p('אנחנו רוצים לוודא שהמייל הזה שייך לך.', { muted: true }),
            p('שלום,'),
            p(`קיבלנו בקשה לרשום את העסק <strong>"${businessName}"</strong> בפלטפורמה שלנו.`),
            p('כדי להבטיח שאתה אכן בעל כתובת המייל הזו, ושהמיילים אכן מגיעים אליך, אנא לחץ על הכפתור למטה:'),
            button(verificationUrl, 'לחץ כאן לאימות המייל'),
            fallbackLink(verificationUrl),
            notice('לפעמים מיילים חשובים מגיעים בטעות לתיקיית הספאם. בדוק שם — וסמן אותנו כ"לא ספאם" כדי שנמשיך להגיע אליך ישירות.', 'לא קיבלת את המייל?'),
            divider(),
            p('הקישור תקף למשך 24 שעות. אם לא ביצעת בקשה זו, אפשר להתעלם ממייל זה.', { muted: true, small: true }),
        ].join(''),
    });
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