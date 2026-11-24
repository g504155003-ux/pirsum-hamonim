import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { Resend } from 'npm:resend@3.2.0';
import { emailShell, kicker, h1, h2, p, list, button, notice, divider } from '../../shared/mchadashEmail.ts';

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        // בדיקת הרשאות מנהל
        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
        }

        const { testEmail, countOnly } = await req.json().catch(() => ({}));

        const getEmailContent = (name) => emailShell({
            title: 'התחדשנו בשבילך!',
            preheader: 'האקספו החרדי הגדול - בדיגיטל',
            body: [
                kicker('האקספו החרדי הגדול - בדיגיטל'),
                h1('התחדשנו בשבילך!'),
                h2(`שלום ${name},`),
                notice('במייל הקודם נפלה טעות בקישור. הנה הקישור התקין לכניסה למערכת:<br><a href="https://pirsum-hamonim.com" style="color:inherit;text-decoration:underline;font-weight:bold;">https://pirsum-hamonim.com</a><br>עמכם הסליחה!', 'שימו לב:', 'red'),
                p('אנחנו נרגשים לעדכן ששדרגנו את אתר <strong>"מ׳חדש"</strong> עם עיצוב חדש, נקי ומודרני!'),
                h2('מה חדש במערכת?'),
                list([
                    '<strong>עיצוב חדשני:</strong> ממשק משתמש משופר ונוח יותר.',
                    '<strong>מותאם לנייד:</strong> חווית גלישה מושלמת מכל מכשיר.',
                    '<strong>מהיר יותר:</strong> שיפורים טכנולוגיים לטעינה מהירה.',
                    '<strong>חיפוש מתקדם:</strong> קל יותר למצוא עסקים בקהילה.',
                ]),
                p('אם טרם הצטרפת למיזם האדיר או שאתה רוצה לערוך את העסק שלך, זה הזמן המושלם להיכנס, לעדכן פרטים וליהנות מהחשיפה המשודרגת.'),
                button('https://pirsum-hamonim.com', 'כנס עכשיו לאתר החדש'),
                divider(),
                p('"מ׳חדש" - הקהילה העסקית של המגזר החרדי.<br>מפרסמים ומתפרסמים ביחד.', { muted: true, small: true, center: true }),
            ].join(''),
        });

        if (testEmail) {
            console.log(`Sending test email to ${testEmail}`);
            await resend.emails.send({
                from: 'מ׳חדש <info@pirsum-hamonim.com>',
                to: testEmail,
                subject: '🚀 [בדיקה] תיקון קישור: התחדשנו! עיצוב חדש ושדרוג חווית השימוש במ׳חדש',
                html: getEmailContent('בעל עסק יקר')
            });
            return Response.json({ success: true, sent: 1, message: "Test email sent" });
        }

        // 1. שליפת כל ההזמנות שנשלחו בעבר
        const invitesPromise = base44.entities.BusinessInvite.list(undefined, 10000);
        
        // 2. שליפת כל המשתמשים הרשומים (כ-Service Role כדי לקבל גישה)
        const usersPromise = base44.asServiceRole.entities.User.list(undefined, 10000);

        const [invites, users] = await Promise.all([invitesPromise, usersPromise]);
        
        // מיפוי נתונים: אימייל -> שם
        const recipientsMap = new Map();

        // קודם נוסיף הזמנות
        if (invites && invites.length > 0) {
            invites.forEach(invite => {
                if (invite.email) {
                    const normalizedEmail = invite.email.trim().toLowerCase();
                    recipientsMap.set(normalizedEmail, invite.business_name || 'בעל עסק יקר');
                }
            });
        }

        // אחר כך נוסיף משתמשים (הם ידרסו את השמות מההזמנות אם יש כפילות, וזה עדיף כי זה שם עדכני)
        if (users && users.length > 0) {
            users.forEach(u => {
                if (u.email) {
                    const normalizedEmail = u.email.trim().toLowerCase();
                    recipientsMap.set(normalizedEmail, u.full_name || 'בעל עסק יקר');
                }
            });
        }

        if (recipientsMap.size === 0) {
            return Response.json({ count: 0, message: "No recipients found" });
        }

        const uniqueEmails = Array.from(recipientsMap.keys());
        
        console.log(`Found ${uniqueEmails.length} unique recipients (Users + Invites)`);

        if (countOnly) {
            return Response.json({ 
                count: uniqueEmails.length, 
                message: `Found ${uniqueEmails.length} unique recipients` 
            });
        }

        let sentCount = 0;
        let failedCount = 0;
        const BATCH_SIZE = 50; 

        // לולאה שרצה בקפיצות של 50
        for (let i = 0; i < uniqueEmails.length; i += BATCH_SIZE) {
            const batch = uniqueEmails.slice(i, i + BATCH_SIZE);
            console.log(`Processing batch ${Math.floor(i / BATCH_SIZE) + 1} (${batch.length} emails)`);

            // שליחת ה-Batch במקביל
            await Promise.all(batch.map(async (email) => {
                try {
                    const name = recipientsMap.get(email);

                    await resend.emails.send({
                        from: 'מ׳חדש <info@pirsum-hamonim.com>',
                        to: email,
                        subject: '🚀 תיקון קישור: התחדשנו! עיצוב חדש ושדרוג חווית השימוש במ׳חדש',
                        html: getEmailContent(name)
                    });
                    sentCount++;
                } catch (error) {
                    console.error(`Failed to send to ${email}:`, error);
                    failedCount++;
                }
            }));

            // השהיה קטנה בין באצ'ים
            if (i + BATCH_SIZE < uniqueEmails.length) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }

        return Response.json({ 
            success: true, 
            sent: sentCount, 
            failed: failedCount,
            total: uniqueEmails.length 
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});