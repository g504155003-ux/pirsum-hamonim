import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';
import { Resend } from 'npm:resend@3.2.0';

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

// Mock Data
const business = {
    name: "פיצה השף המהיר",
    description: "פיצרייה איכותית עם גבינה אמיתית, בצק דק ותוספות טריות יום יום. משלוחים לכל רחבי העיר.",
    locations: ["ירושלים", "בני ברק"],
    created_by: "demo@user.com",
    view_count: 154,
    current_month_recipients_count: 5
};

const templates = [
    {
        name: "אישור עסק",
        subject: `🎉 העסק "${business.name}" אושר ועלה לפרסום!`,
        html: `
            <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.6; color: #334155;">
                <h2 style="color: #0f172a; border-bottom: 4px solid #0d9488; padding-bottom: 10px;">🎉 מזל טוב! העסק שלך אושר!</h2>
                <p>שלום,</p>
                <p>יש לנו חדשות מעולות! העסק שלך <strong>"${business.name}"</strong> אושר ועכשיו מופיע באתר "פרסום המונים".</p>
                
                <div style="background-color: #f0fdfa; border: 2px solid #0d9488; border-radius: 12px; padding: 24px; margin: 24px 0;">
                    <h3 style="color: #0f766e; margin-top: 0;">🚀 מה הלאה?</h3>
                    <ul style="list-style: none; padding: 0; margin: 0;">
                        <li style="margin: 10px 0; display: flex; align-items: center; gap: 8px;">
                            <span style="color: #0d9488; font-weight: bold;">✅</span>
                            <span>העסק שלך כעת גלוי לכל המבקרים באתר</span>
                        </li>
                        <li style="margin: 10px 0; display: flex; align-items: center; gap: 8px;">
                            <span style="color: #0d9488; font-weight: bold;">✅</span>
                            <span>תוכל לערוך ולעדכן את פרטי העסק בכל עת</span>
                        </li>
                        <li style="margin: 10px 0; display: flex; align-items: center; gap: 8px;">
                            <span style="color: #0d9488; font-weight: bold;">✅</span>
                            <span>המשך לשלוח פרסומים חודשיים כדי לשמור על העסק פעיל</span>
                        </li>
                    </ul>
                </div>
                
                <div style="text-align: center; margin: 32px 0;">
                    <a href="https://pirsum-hamonim.com" style="background: #0d9488; color: white; padding: 16px 32px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 12px rgba(13, 148, 136, 0.3);">
                        כנס ללוח הבקרה שלך
                    </a>
                </div>
                
                <p style="color: #475569; margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
                    תודה שהצטרפת לקהילת "פרסום המונים"!<br>
                    <strong>צוות פרסום המונים</strong>
                </p>
            </div>
        `
    },
    {
        name: "התראה 1 (נשארו 3 ימים)",
        subject: `⏰ התראה: נשארו 3 ימים לסיום הפרסום של "${business.name}"`,
        html: `
            <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.6; color: #334155;">
                <h2 style="color: #0f172a; border-bottom: 4px solid #f59e0b; padding-bottom: 10px;">⏰ התראת תזכורת</h2>
                <p>שלום,</p>
                <p>זו תזכורת שחודש הפרסום של העסק שלך <strong>"${business.name}"</strong> מסתיים בקרוב.</p>
                
                <div style="background-color: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center;">
                    <h3 style="color: #92400e; margin-top: 0; font-size: 24px;">נשארו רק 3 ימים!</h3>
                    <p style="font-size: 18px; color: #78350f; font-weight: bold;">כדי לשמור על העסק שלך פעיל, עליך לשלוח פרסום ל-7 נמענים חדשים.</p>
                </div>
                
                <div style="background-color: #e0e7ff; border: 2px solid #6366f1; border-radius: 12px; padding: 20px; margin: 20px 0;">
                    <h3 style="color: #312e81; margin-top: 0;">👀 העסק שלך כבר קיבל ${business.view_count} צפיות!</h3>
                    <p style="font-size: 16px; color: #4338ca;">חבל שהעסק לא ימשיך להיות גלוי באתר ויפסיד עוד צפיות ופוטנציאל ללקוחות חדשים.</p>
                </div>
                
                <div style="text-align: center; margin: 32px 0;">
                    <a href="#" style="background: #0d9488; color: white; padding: 16px 32px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 12px rgba(13, 148, 136, 0.3);">
                        שלח פרסום עכשיו
                    </a>
                </div>
                
                <p style="color: #475569; margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
                    בהצלחה,<br>
                    <strong>צוות פרסום המונים</strong>
                </p>
            </div>
        `
    },
    {
        name: "התראה 2 (פג תוקף)",
        subject: `🚨 דחוף: פרסום העסק "${business.name}" הסתיים`,
        html: `
            <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.6; color: #334155;">
                <h2 style="color: #0f172a; border-bottom: 4px solid #dc2626; padding-bottom: 10px;">🚨 פרסום העסק שלך הסתיים</h2>
                <p>שלום,</p>
                <p>חודש הפרסום של העסק <strong>"${business.name}"</strong> הסתיים.</p>
                
                <div style="background-color: #fee2e2; border: 2px solid #dc2626; border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center;">
                    <h3 style="color: #991b1b; margin-top: 0; font-size: 24px;">העסק שלך אינו מופיע יותר באתר</h3>
                    <p style="font-size: 18px; color: #7f1d1d; font-weight: bold;">לקוחות פוטנציאליים לא יכולים למצוא אותך כרגע.</p>
                </div>
                
                <div style="background: #f8fafc; border-radius: 12px; padding: 24px; border: 1px solid #e2e8f0; margin: 24px 0;">
                    <h3 style="color: #0f172a; margin-top: 0;">🔄 איך אני מחזיר את העסק לאוויר?</h3>
                    <p style="color: #475569;">כדי להחזיר את העסק לאתר ולהמשיך לקבל חשיפה:</p>
                    <ol style="font-size: 16px; line-height: 1.8; color: #334155; padding-right: 20px;">
                        <li style="margin-bottom: 10px;">היכנס ללוח הבקרה שלך</li>
                        <li style="margin-bottom: 10px;">שלח פרסום ל-7 נמענים חדשים</li>
                        <li style="margin-bottom: 10px;">העסק יחזור להיות פעיל ל-30 יום נוספים באופן מיידי!</li>
                    </ol>
                </div>
                
                <div style="text-align: center; margin: 32px 0;">
                    <a href="#" style="background: #dc2626; color: white; padding: 16px 32px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 12px rgba(220, 38, 38, 0.3);">
                        חזור לפרסום עכשיו!
                    </a>
                </div>
                
                <p style="color: #475569; margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
                    אנחנו כאן לעזור!<br>
                    <strong>צוות פרסום המונים</strong>
                </p>
            </div>
        `
    },
    {
        name: "המלצה ללקוח (מהעסק)",
        subject: `${business.name} - המלצה על עסק מעולה`,
        html: `
            <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.6; color: #334155;">
                <h2 style="color: #0f172a;">שלום!</h2>
                <p>${business.name} חושב/ת שהעסק שלו יכול לעניין אותך:</p>
                
                <div style="background: #0f172a; border-radius: 16px; padding: 24px; margin: 24px 0; color: white; border-bottom: 4px solid #0d9488;">
                    <h3 style="margin-top: 0; font-size: 24px;">${business.name}</h3>
                    <p style="font-size: 16px; margin: 16px 0; color: #cbd5e1;">${business.description}</p>
                    <p style="font-size: 14px; opacity: 0.9;">📍 ${business.locations.join(', ')}</p>
                </div>
                
                <div style="text-align: center; margin: 32px 0;">
                    <a href="#" style="background: #0d9488; color: white; padding: 16px 32px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 12px rgba(13, 148, 136, 0.3);">
                        לחץ כאן לצפייה בעסק
                    </a>
                </div>
                
                <div style="background-color: #f0fdfa; border: 2px solid #0d9488; border-radius: 12px; padding: 16px; margin: 20px 0; text-align: center;">
                    <p style="color: #0f766e; font-size: 16px; font-weight: bold; margin: 0; line-height: 1.5;">
                        העסק ${business.name} מפורסם ב"פרסום המונים" - פלטפורמת פרסום עסקים ונותני שירות למגזר החרדי
                    </p>
                </div>
                
                <div style="background-color: #f8fafc; border-radius: 12px; padding: 20px; margin: 24px 0; border: 1px solid #e2e8f0;">
                    <h4 style="color: #0f172a; margin-top: 0;">💡 מה זה "פרסום המונים"?</h4>
                    <p style="color: #475569; font-size: 14px; line-height: 1.6;">
                        "פרסום המונים" היא קהילה של עסקים חרדיים שמפרסמים אחד את השני.
                        כשאתם כותבים המלצה, אתם עוזרים לעסקים מהקהילה לצמוח ולהתפתח!
                    </p>
                </div>
                
                <p style="color: #94a3b8; font-size: 12px; margin-top: 32px; border-top: 1px solid #e2e8f0; padding-top: 16px;">
                    קיבלת מייל זה כי ${business.name} חשב שזה יעניין אותך. 
                    אם אינך מעוניין לקבל מיילים נוספים, אנא עדכן את ${business.name}.
                </p>
            </div>
        `
    },
    {
        name: "מייל דחיפה (Push)",
        subject: `🚀 סיים את רישום העסק "${business.name}" - רק 2 נמענים נותרו!`,
        html: `
            <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.6; color: #334155;">
                <h2 style="color: #0f172a; border-bottom: 4px solid #f59e0b; padding-bottom: 10px;">⏰ העסק שלך כמעט מוכן לפרסום!</h2>
                <p>שלום,</p>
                <p>ראינו שהתחלת לרשום את העסק <strong>"${business.name}"</strong> ב"פרסום המונים", אך טרם השלמת את התהליך.</p>
                
                <div style="background-color: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center;">
                    <h3 style="color: #92400e; margin-top: 0; font-size: 24px;">נשארו רק 2 נמענים נוספים! 🎯</h3>
                    <p style="font-size: 18px; color: #78350f; font-weight: bold;">כבר הזנת 5 מתוך 7 הנדרשים - כמעט שם!</p>
                </div>
                
                <div style="text-align: center; margin: 32px 0;">
                    <a href="#" style="background: #f59e0b; color: #451a03; padding: 16px 32px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);">
                        השלם את הרישום עכשיו! 🚀
                    </a>
                </div>
                
                <p style="color: #475569; margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
                    מחכים לראות את העסק שלך באוויר,<br>
                    <strong>צוות פרסום המונים</strong>
                </p>
            </div>
        `
    }
];

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Unauthorized' }, { status: 403 });
        }

        const { email } = await req.json();
        const targetEmail = email || "KOBI@MEDIA-DEAL.CO.IL";

        const results = [];

        for (const template of templates) {
            try {
                const data = await resend.emails.send({
                    from: "צוות פרסום המונים <info@pirsum-hamonim.com>",
                    to: targetEmail,
                    subject: `[בדיקה] ${template.name}: ${template.subject}`,
                    html: template.html,
                    reply_to: "info@pirsum-hamonim.com"
                });
                results.push({ name: template.name, status: "sent", id: data.id });
            } catch (err) {
                console.error(`Failed to send ${template.name}`, err);
                results.push({ name: template.name, status: "failed", error: err.message });
            }
        }

        return Response.json({ 
            success: true, 
            message: `Sent ${results.filter(r => r.status === 'sent').length} templates to ${targetEmail}`,
            results 
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});