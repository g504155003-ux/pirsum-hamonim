import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { Resend } from 'npm:resend@3.2.0';

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        // בדיקת הרשאות מנהל
        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Unauthorized: Admin access required' }, { status: 403 });
        }

        const { testEmail } = await req.json().catch(() => ({}));

        if (testEmail) {
            console.log(`Sending test email to ${testEmail}`);
            await resend.emails.send({
                from: 'פרסום המונים <info@pirsum-hamonim.com>',
                to: testEmail,
                subject: '🚀 [בדיקה] תיקון קישור: התחדשנו! עיצוב חדש ושדרוג חווית השימוש בפרסום המונים',
                html: `
                    <div dir="rtl" style="font-family: 'Assistant', Arial, sans-serif; text-align: right; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto;">
                        <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 30px; border-radius: 16px 16px 0 0; text-align: center;">
                            <h1 style="color: white; margin: 0; font-size: 28px;">התחדשנו בשבילך! ✨</h1>
                            <p style="color: #94a3b8; font-size: 18px; margin-top: 10px;">האקספו החרדי הגדול - בדיגיטל</p>
                        </div>
                        
                        <div style="background-color: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 16px 16px;">
                            <h2 style="color: #0d9488; margin-top: 0;">שלום בעל עסק יקר,</h2>
                            
                            <p style="font-size: 16px; background-color: #fff1f2; padding: 15px; border-radius: 8px; border-right: 4px solid #e11d48; color: #be123c; margin-bottom: 20px;">
                                    <strong>שימו לב:</strong> במייל הקודם נפלה טעות בקישור. הנה הקישור התקין לכניסה למערכת:<br><a href="https://pirsum-hamonim.com" style="color: #be123c; text-decoration: underline; font-weight: bold;">https://pirsum-hamonim.com</a><br>עמכם הסליחה! 🙏
                                </p>
                                <p style="font-size: 16px;">אנחנו נרגשים לעדכן ששדרגנו את אתר <strong>"פרסום המונים"</strong> עם עיצוב חדש, נקי ומודרני!</p>
                            
                            <div style="background-color: #f0fdfa; border-right: 4px solid #0d9488; padding: 20px; margin: 25px 0; border-radius: 8px;">
                                <h3 style="margin: 0 0 15px 0; color: #115e59;">מה חדש במערכת?</h3>
                                <ul style="padding-right: 20px; margin: 0;">
                                    <li style="margin-bottom: 10px;">🎨 <strong>עיצוב חדשני:</strong> ממשק משתמש משופר ונוח יותר.</li>
                                    <li style="margin-bottom: 10px;">📱 <strong>מותאם לנייד:</strong> חווית גלישה מושלמת מכל מכשיר.</li>
                                    <li style="margin-bottom: 10px;">⚡ <strong>מהיר יותר:</strong> שיפורים טכנולוגיים לטעינה מהירה.</li>
                                    <li style="margin-bottom: 0;">🔍 <strong>חיפוש מתקדם:</strong> קל יותר למצוא עסקים בקהילה.</li>
                                </ul>
                            </div>

                            <p style="font-size: 16px;">
                                אם טרם הצטרפת למיזם האדיר או שאתה רוצה לערוך את העסק שלך, זה הזמן המושלם להיכנס, לעדכן פרטים וליהנות מהחשיפה המשודרגת.
                            </p>

                            <div style="text-align: center; margin: 40px 0;">
                                <a href="https://pirsum-hamonim.com" style="background-color: #0f172a; color: white; padding: 16px 32px; text-decoration: none; font-weight: bold; border-radius: 12px; font-size: 18px; display: inline-block; box-shadow: 0 4px 6px -1px rgba(15, 23, 42, 0.2);">
                                    כנס עכשיו לאתר החדש 🚀
                                </a>
                            </div>

                            <p style="font-size: 14px; color: #64748b; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 20px; margin-top: 30px;">
                                "פרסום המונים" - הקהילה העסקית של המגזר החרדי.<br>
                                מפרסמים ומתפרסמים ביחד.
                            </p>
                        </div>
                    </div>
                `
            });
            return Response.json({ success: true, sent: 1, message: "Test email sent" });
        }

        // שליפת כל ההזמנות שנשלחו בעבר
        const invites = await base44.entities.BusinessInvite.list(undefined, 10000);
        
        if (!invites || invites.length === 0) {
            return Response.json({ count: 0, message: "No invites found" });
        }

        // סינון מיילים כפולים
        const uniqueEmails = [...new Set(invites.map(invite => invite.email))];
        
        console.log(`Found ${uniqueEmails.length} unique recipients`);

        let sentCount = 0;
        let failedCount = 0;

        // שליחת המיילים בלולאה (כדי לא לעבור את המגבלות בבת אחת)
        // Resend תומך ב-Batch, אבל בשביל הפשטות והבקרה נעשה בלולאה עם השהיה קטנה אם צריך
        for (const email of uniqueEmails) {
            try {
                const inviteData = invites.find(i => i.email === email);
                const businessName = inviteData?.business_name || 'בעל עסק יקר';

                await resend.emails.send({
                    from: 'פרסום המונים <info@pirsum-hamonim.com>',
                    to: email,
                    subject: '🚀 תיקון קישור: התחדשנו! עיצוב חדש ושדרוג חווית השימוש בפרסום המונים',
                    html: `
                        <div dir="rtl" style="font-family: 'Assistant', Arial, sans-serif; text-align: right; line-height: 1.6; color: #334155; max-width: 600px; margin: 0 auto;">
                            <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 30px; border-radius: 16px 16px 0 0; text-align: center;">
                                <h1 style="color: white; margin: 0; font-size: 28px;">התחדשנו בשבילך! ✨</h1>
                                <p style="color: #94a3b8; font-size: 18px; margin-top: 10px;">האקספו החרדי הגדול - בדיגיטל</p>
                            </div>
                            
                            <div style="background-color: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 16px 16px;">
                                <h2 style="color: #0d9488; margin-top: 0;">שלום ${businessName},</h2>
                                
                                <p style="font-size: 16px; background-color: #fff1f2; padding: 15px; border-radius: 8px; border-right: 4px solid #e11d48; color: #be123c; margin-bottom: 20px;">
                                    <strong>שימו לב:</strong> במייל הקודם נפלה טעות בקישור. הנה הקישור התקין לכניסה למערכת:<br><a href="https://pirsum-hamonim.com" style="color: #be123c; text-decoration: underline; font-weight: bold;">https://pirsum-hamonim.com</a><br>עמכם הסליחה! 🙏
                                </p>
                                <p style="font-size: 16px;">אנחנו נרגשים לעדכן ששדרגנו את אתר <strong>"פרסום המונים"</strong> עם עיצוב חדש, נקי ומודרני!</p>
                                
                                <div style="background-color: #f0fdfa; border-right: 4px solid #0d9488; padding: 20px; margin: 25px 0; border-radius: 8px;">
                                    <h3 style="margin: 0 0 15px 0; color: #115e59;">מה חדש במערכת?</h3>
                                    <ul style="padding-right: 20px; margin: 0;">
                                        <li style="margin-bottom: 10px;">🎨 <strong>עיצוב חדשני:</strong> ממשק משתמש משופר ונוח יותר.</li>
                                        <li style="margin-bottom: 10px;">📱 <strong>מותאם לנייד:</strong> חווית גלישה מושלמת מכל מכשיר.</li>
                                        <li style="margin-bottom: 10px;">⚡ <strong>מהיר יותר:</strong> שיפורים טכנולוגיים לטעינה מהירה.</li>
                                        <li style="margin-bottom: 0;">🔍 <strong>חיפוש מתקדם:</strong> קל יותר למצוא עסקים בקהילה.</li>
                                    </ul>
                                </div>

                                <p style="font-size: 16px;">
                                    אם טרם הצטרפת למיזם האדיר או שאתה רוצה לערוך את העסק שלך, זה הזמן המושלם להיכנס, לעדכן פרטים וליהנות מהחשיפה המשודרגת.
                                </p>

                                <div style="text-align: center; margin: 40px 0;">
                                    <a href="https://pirsum-hamonim.com" style="background-color: #0f172a; color: white; padding: 16px 32px; text-decoration: none; font-weight: bold; border-radius: 12px; font-size: 18px; display: inline-block; box-shadow: 0 4px 6px -1px rgba(15, 23, 42, 0.2);">
                                        כנס עכשיו לאתר החדש 🚀
                                    </a>
                                </div>

                                <p style="font-size: 14px; color: #64748b; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 20px; margin-top: 30px;">
                                    "פרסום המונים" - הקהילה העסקית של המגזר החרדי.<br>
                                    מפרסמים ומתפרסמים ביחד.
                                </p>
                            </div>
                        </div>
                    `
                });
                sentCount++;
                // השהיה קטנה למניעת עומס
                await new Promise(resolve => setTimeout(resolve, 100)); 
            } catch (error) {
                console.error(`Failed to send to ${email}:`, error);
                failedCount++;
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