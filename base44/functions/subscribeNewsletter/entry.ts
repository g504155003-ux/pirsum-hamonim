import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';
import { emailShell, kicker, h1, p, button, fallbackLink, notice, divider, infoBox } from '../../shared/mchadashEmail.ts';

function generateVerificationEmailHtml(verificationUrl) {
    return emailShell({
        title: 'אימות הרשמה לניוזלטר - מ׳חדש',
        preheader: 'רגע אחד לפני שממשיכים — נאמת את כתובת המייל שלך',
        body: [
            kicker('ניוזלטר מבצעים'),
            h1('ברוכים הבאים לניוזלטר', 'המבצעים!'),
            p('רגע אחד לפני שממשיכים — נאמת את כתובת המייל שלך.', { muted: true }),
            p('שלום,'),
            p('נרשמת לניוזלטר המבצעים של מ׳חדש — מעולה!'),
            p('כדי לוודא שזו כתובת המייל שלך ושהמיילים שלנו לא יגיעו לספאם, אנא לחץ על הכפתור למטה:'),
            button(verificationUrl, 'אני מאמת את המייל שלי'),
            fallbackLink(verificationUrl),
            notice('לפעמים מיילים חשובים מגיעים בטעות לתיקיית הספאם. בדוק שם — וסמן אותנו כ"לא ספאם".', 'לא קיבלת את המייל?'),
            divider(),
            p('הקישור תקף למשך 24 שעות. אם לא ביצעת בקשה זו, אפשר להתעלם ממייל זה.', { muted: true, small: true }),
        ].join(''),
    });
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
        const html = emailShell({
            title: subject,
            hideAutomatedMessage: true,
            body: [
                kicker('התראת מערכת'),
                h1('מנוי חדש לניוזלטר המבצעים!'),
                infoBox([
                    ['סוג הרשמה', type === 'email' ? 'מייל' : 'וואטסאפ'],
                    ['פרטי קשר', contact],
                ]),
                p(`התקבל ב: ${new Date().toLocaleString('he-IL')}`, { muted: true, small: true }),
            ].join(''),
        });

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