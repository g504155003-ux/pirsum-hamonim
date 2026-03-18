import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';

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
            <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                <h2 style="color: #10b981;">מזל טוב! העסק שלך אושר!</h2>
                <p>שלום,</p>
                <p>יש לנו חדשות מעולות! העסק שלך <strong>"${business.name}"</strong> אושר ועכשיו מופיע באתר "פרסום המונים".</p>
                
                <div style="background-color: #f0fdfa; border: 1px solid #ccfbf1; border-radius: 12px; padding: 20px; margin: 20px 0;">
                    <h3 style="color: #0f766e; margin-top: 0;">מה הלאה?</h3>
                    <p>✅ העסק שלך כעת גלוי לכל המבקרים באתר</p>
                    <p>✅ תוכל לערוך ולעדכן את פרטי העסק בכל עת</p>
                    <p>✅ המשך לשלוח פרסומים חודשיים כדי לשמור על העסק פעיל</p>
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="https://pirsum-hamonim.com" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 6px -1px rgba(13, 148, 136, 0.2);">
                        כנס ללוח הבקרה שלך
                    </a>
                </div>
                
                <p>תודה שהצטרפת לקהילת "פרסום המונים"!</p>
                <p>בהצלחה,<br>צוות פרסום המונים</p>
            </div>
        `
    },
    {
        name: "התראה 1 (נשארו 3 ימים)",
        subject: `⏰ התראה: נשארו 3 ימים לסיום הפרסום של "${business.name}"`,
        html: `
            <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                <h2 style="color: #f59e0b;">⏰ התראת תזכורת</h2>
                <p>שלום,</p>
                <p>זו תזכורת שחודש הפרסום של העסק שלך <strong>"${business.name}"</strong> מסתיים בקרוב.</p>
                
                <div style="background-color: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                    <h3 style="color: #92400e; margin-top: 0;">נשארו רק 3 ימים!</h3>
                    <p style="font-size: 18px; color: #78350f;">כדי לשמור על העסק שלך פעיל, עליך לשלוח פרסום ל-7 נמענים חדשים.</p>
                </div>
                
                <div style="background-color: #e0e7ff; border: 2px solid #6366f1; border-radius: 12px; padding: 20px; margin: 20px 0;">
                    <h3 style="color: #312e81; margin-top: 0;">👀 העסק שלך כבר קיבל ${business.view_count} צפיות!</h3>
                    <p style="font-size: 16px; color: #4338ca;">חבל שהעסק לא ימשיך להיות גלוי באתר ויפסיד עוד צפיות ופוטנציאל ללקוחות חדשים.</p>
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="#" style="background: #0d9488; color: white; padding: 15px 30px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 6px -1px rgba(13, 148, 136, 0.2);">
                        שלח פרסום עכשיו
                    </a>
                </div>
            </div>
        `
    },
    {
        name: "התראה 2 (פג תוקף)",
        subject: `🚨 דחוף: פרסום העסק "${business.name}" הסתיים`,
        html: `
            <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                <h2 style="color: #dc2626;">🚨 פרסום העסק שלך הסתיים</h2>
                <p>שלום,</p>
                <p>חודש הפרסום של העסק <strong>"${business.name}"</strong> הסתיים.</p>
                
                <div style="background-color: #fee2e2; border: 2px solid #dc2626; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                    <h3 style="color: #991b1b; margin-top: 0;">העסק שלך אינו מופיע יותר באתר</h3>
                    <p style="font-size: 18px; color: #7f1d1d;">לקוחות פוטנציאליים לא יכולים למצוא אותך כרגע.</p>
                </div>
                
                <h3 style="color: #0d9488;">איך אני מחזיר את העסק לאוויר?</h3>
                <p>כדי להחזיר את העסק לאתר ולהמשיך לקבל חשיפה:</p>
                <ol style="font-size: 16px; line-height: 2;">
                    <li>היכנס ללוח הבקרה שלך</li>
                    <li>שלח פרסום ל-7 נמענים חדשים</li>
                    <li>העסק יחזור להיות פעיל ל-30 יום נוספים</li>
                </ol>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="#" style="background: #ef4444; color: white; padding: 15px 30px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 6px -1px rgba(239, 68, 68, 0.2);">
                        חזור לפרסום עכשיו!
                    </a>
                </div>
            </div>
        `
    },
    {
        name: "המלצה ללקוח (מהעסק)",
        subject: `${business.name} - המלצה על עסק מעולה`,
        html: `
            <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.6;">
                <h2 style="color: #0f172a;">שלום!</h2>
                <p>${business.name} חושב/ת שהעסק הזה יכול לעניין אותך:</p>
                
                <div style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius: 16px; padding: 24px; margin: 24px 0; color: white; border-bottom: 4px solid #14b8a6;">
                    <h3 style="margin-top: 0; font-size: 24px;">${business.name}</h3>
                    <p style="font-size: 16px; margin: 16px 0;">${business.description}</p>
                    <p style="font-size: 14px; opacity: 0.9;">📍 ${business.locations.join(', ')}</p>
                </div>
                
                <div style="text-align: center; margin: 32px 0;">
                    <a href="#" style="background: #0d9488; color: white; padding: 16px 32px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 6px rgba(13, 148, 136, 0.25);">
                        לחץ כאן לצפייה בעסק
                    </a>
                </div>
                
                <div style="background-color: #f3f4f6; border-radius: 12px; padding: 20px; margin: 24px 0;">
                    <h4 style="color: #4b5563; margin-top: 0;">💡 מה זה "פרסום המונים"?</h4>
                    <p style="color: #6b7280; font-size: 14px; line-height: 1.6;">
                        "פרסום המונים" היא קהילה של עסקים חרדיים שמפרסמים אחד את השני.
                    </p>
                </div>
            </div>
        `
    },
    {
        name: "מייל דחיפה (Push)",
        subject: `🚀 סיים את רישום העסק "${business.name}" - רק 2 נמענים נותרו!`,
        html: `
            <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                <h2 style="color: #f59e0b;">⏰ העסק שלך כמעט מוכן לפרסום!</h2>
                <p>שלום,</p>
                <p>ראינו שהתחלת לרשום את העסק <strong>"${business.name}"</strong> ב"פרסום המונים", אך טרם השלמת את התהליך.</p>
                
                <div style="background-color: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                    <h3 style="color: #92400e; margin-top: 0;">נשארו רק 2 נמענים נוספים! 🎯</h3>
                    <p style="font-size: 18px; color: #78350f;">כבר הזנת 5 מתוך 7 הנדרשים - כמעט שם!</p>
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="#" style="background: #f59e0b; color: #451a03; padding: 15px 30px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 6px -1px rgba(245, 158, 11, 0.2);">
                        השלם את הרישום עכשיו! 🚀
                    </a>
                </div>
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
                const response = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                    to: targetEmail,
                    subject: `[בדיקה] ${template.name}: ${template.subject}`,
                    html: template.html,
                    from_name: "צוות פרסום המונים",
                    reply_to: "info@pirsum-hamonim.com"
                });
                
                if (response.data && response.data.success) {
                    results.push({ name: template.name, status: "sent", id: response.data.messageId });
                } else {
                    throw new Error(response.data?.error || "Unknown error");
                }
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