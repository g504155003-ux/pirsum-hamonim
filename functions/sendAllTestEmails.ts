import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';
import { Resend } from 'npm:resend@3.2.0';

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

// --- פונקציית המעטפת המותגית (Navy & Teal) עם הפונט החדש ---
const generateSystemEmail = (title, mainContent, actionButton) => {
    const brandDarkBlue = '#0f172a';
    const brandTeal = '#14b8a6';
    const backgroundColor = '#f3f4f6';

    return `
    <!DOCTYPE html>
    <html lang="he" dir="rtl">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Assistant:wght@200;300;400;600;700;800&display=swap" rel="stylesheet">
        <style>
            body { margin: 0; padding: 0; background-color: ${backgroundColor}; font-family: 'Assistant', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; }
            a { color: ${brandTeal}; text-decoration: none; font-weight: 700; }
            a:hover { text-decoration: underline; color: #0d9488; }
            .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
            .content { line-height: 1.6; color: #334155; font-family: 'Assistant', sans-serif; }
            h1, h2, h3, h4, h5, h6 { font-family: 'Assistant', sans-serif; font-weight: 800; margin-top: 0; }
            @media only screen and (max-width: 600px) {
                .container { width: 100% !important; }
                .body-padding { padding: 20px !important; }
                h1 { font-size: 24px !important; }
            }
        </style>
    </head>
    <body style="margin: 0; padding: 0; background-color: ${backgroundColor};">
        <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
                <td align="center" style="padding: 40px 0;">
                    <table border="0" cellpadding="0" cellspacing="0" width="600" class="container" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                        <tr>
                            <td align="center" style="background-color: ${brandDarkBlue}; padding: 35px 0; border-bottom: 4px solid ${brandTeal};">
                                <h1 style="color: #ffffff; margin: 0; font-size: 26px; font-weight: 700; letter-spacing: 0.5px;">פרסום המונים</h1>
                                <p style="color: ${brandTeal}; margin: 5px 0 0 0; font-size: 14px; font-weight: 500;">מערכת הניהול</p>
                            </td>
                        </tr>
                        <tr>
                            <td class="body-padding" style="padding: 40px; text-align: right; direction: rtl;">
                                <div class="content" style="font-size: 16px; color: #334155;">
                                    ${mainContent}
                                    ${actionButton ? `
                                    <div style="text-align: center; margin-top: 35px; margin-bottom: 20px;">
                                        <a href="${actionButton.url}" style="background-color: ${actionButton.color || brandTeal}; color: #ffffff; padding: 14px 40px; text-decoration: none; border-radius: 12px; font-weight: 800; font-size: 18px; display: inline-block; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                                            ${actionButton.text}
                                        </a>
                                    </div>
                                    ` : ''}
                                </div>
                            </td>
                        </tr>
                        <tr>
                            <td style="background-color: #f8fafc; padding: 25px; text-align: center; border-top: 1px solid #e2e8f0;">
                                <p style="margin: 0; font-size: 14px; color: #64748b;">
                                    הודעה אוטומטית ממערכת פרסום המונים | כל הזכויות שמורות
                                </p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    `;
};

// Mock Data
const business = {
    name: "פיצה השף המהיר",
    description: "פיצרייה איכותית עם גבינה אמיתית, בצק דק ותוספות טריות יום יום. משלוחים לכל רחבי העיר.",
    locations: ["ירושלים", "בני ברק"],
    created_by: "demo@user.com",
    view_count: 154,
    current_month_recipients_count: 5
};

const dashboardUrl = "https://pirsum-hamonim.com/dashboard";

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // בדיקת הרשאות (לא חובה לטסטים, אך מומלץ)
        // const user = await base44.auth.me().catch(() => null);
        // if (!user || user.role !== 'admin') { ... }

        const { email } = await req.json();
        const targetEmail = email || "KOBI@MEDIA-DEAL.CO.IL";

        // הגדרת הטמפלייטים המעוצבים
        const templates = [
            {
                // --- 1. אישור עסק ---
                name: "אישור עסק",
                subject: `🎉 העסק "${business.name}" אושר ועלה לפרסום!`,
                html: generateSystemEmail(
                    `העסק אושר בהצלחה`,
                    `
                    <h2 style="color: #0f172a; margin-top: 0;">מזל טוב! העסק באוויר.</h2>
                    <p>יש לנו חדשות מעולות! העסק שלך <strong>"${business.name}"</strong> עבר את הבדיקה ואושר לפרסום.</p>
                    
                    <div style="background-color: #f0fdfa; border-right: 4px solid #14b8a6; border-radius: 4px; padding: 15px; margin: 20px 0;">
                        <h3 style="color: #0f766e; margin: 0 0 10px 0; font-size: 18px;">מה הסטטוס כרגע?</h3>
                        <p style="margin: 5px 0;">✅ העסק גלוי לכל המבקרים באתר</p>
                        <p style="margin: 5px 0;">✅ ניתן לערוך את הפרטים בכל רגע</p>
                        <p style="margin: 5px 0;">✅ המשך לשלוח פרסומים חודשיים כדי להישאר באוויר</p>
                    </div>
                    `,
                    { text: 'כנס ללוח הבקרה שלך', url: dashboardUrl, color: '#14b8a6' } // טורקיז
                )
            },
            {
                // --- 2. התראה 3 ימים (כתום) ---
                name: "התראה 1 (נשארו 3 ימים)",
                subject: `⏰ התראה: נשארו 3 ימים לסיום הפרסום של "${business.name}"`,
                html: generateSystemEmail(
                    `התראת סיום תקופה`,
                    `
                    <h2 style="color: #0f172a; margin-top: 0;">החודש מתקרב לסיומו...</h2>
                    <p>זו תזכורת שחודש הפרסום של העסק <strong>"${business.name}"</strong> עומד להסתיים.</p>
                    
                    <div style="background-color: #fffbeb; border-right: 4px solid #f59e0b; border-radius: 4px; padding: 15px; margin: 20px 0;">
                        <h3 style="color: #92400e; margin: 0 0 5px 0; font-size: 18px;">נשארו רק 3 ימים!</h3>
                        <p style="color: #78350f; margin: 0;">כדי לשמור על העסק פעיל, עליך לשלוח פרסום ל-7 נמענים חדשים.</p>
                    </div>
                    
                    <div style="background-color: #e0e7ff; border: 1px solid #c7d2fe; border-radius: 8px; padding: 15px; margin-top: 20px;">
                        <strong style="color: #312e81;">👀 נתון מעניין:</strong>
                        <span style="color: #4338ca;">העסק שלך צבר החודש ${business.view_count} צפיות! חבל לאבד את המומנטום.</span>
                    </div>
                    `,
                    { text: 'שלח פרסום עכשיו', url: dashboardUrl, color: '#d97706' } // כפתור כתום
                )
            },
            {
                // --- 3. התראה פג תוקף (אדום) ---
                name: "התראה 2 (פג תוקף)",
                subject: `🚨 דחוף: פרסום העסק "${business.name}" הסתיים`,
                html: generateSystemEmail(
                    `הפרסום הסתיים`,
                    `
                    <h2 style="color: #0f172a; margin-top: 0;">הפרסום נעצר.</h2>
                    <p>תקופת הפרסום של העסק <strong>"${business.name}"</strong> הסתיימה.</p>
                    
                    <div style="background-color: #fef2f2; border-right: 4px solid #dc2626; border-radius: 4px; padding: 15px; margin: 20px 0;">
                        <h3 style="color: #991b1b; margin: 0 0 5px 0; font-size: 18px;">העסק הוסר מהאתר</h3>
                        <p style="color: #7f1d1d; margin: 0;">לקוחות פוטנציאליים לא יכולים למצוא אותך כרגע.</p>
                    </div>
                    
                    <h3 style="color: #0f172a; font-size: 18px;">איך מחזירים את העסק לאוויר?</h3>
                    <ol style="line-height: 1.8; color: #475569;">
                        <li>נכנסים ללוח הבקרה</li>
                        <li>שולחים פרסום ל-7 נמענים חדשים</li>
                        <li>העסק חוזר לפעילות מיידית ל-30 יום</li>
                    </ol>
                    `,
                    { text: 'חזור לפרסום עכשיו!', url: dashboardUrl, color: '#dc2626' } // כפתור אדום
                )
            },
            {
                // --- 4. המלצה ללקוח ---
                name: "המלצה ללקוח (מהעסק)",
                subject: `${business.name} - המלצה על עסק מעולה`,
                html: generateSystemEmail(
                    `המלצה חמה`,
                    `
                    <h2 style="color: #0f172a; margin-top: 0;">שלום!</h2>
                    <p><strong>${business.name}</strong> חושב/ת שהעסק הזה עשוי לעניין אותך:</p>
                    
                    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 25px; margin: 25px 0; text-align: center;">
                        <h3 style="color: #0f172a; font-size: 22px; margin-top: 0;">${business.name}</h3>
                        <p style="color: #475569; font-size: 16px;">${business.description}</p>
                        <p style="color: #14b8a6; font-weight: bold; font-size: 14px;">📍 ${business.locations.join(', ')}</p>
                    </div>
                    
                    <div style="background-color: #f0fdfa; padding: 15px; border-radius: 8px; font-size: 14px; color: #0f766e;">
                        <strong>💡 מה זה "פרסום המונים"?</strong>
                        <br>קהילה של עסקים חרדיים שמפרסמים אחד את השני ומגיעים לקהל רחב יותר.
                    </div>
                    `,
                    { text: 'לחץ כאן לצפייה בעסק', url: dashboardUrl, color: '#14b8a6' } // טורקיז
                )
            },
            {
                // --- 5. מייל Push (נטישת טופס) ---
                name: "מייל דחיפה (Push)",
                subject: `🚀 סיים את רישום העסק "${business.name}" - רק 2 נמענים נותרו!`,
                html: generateSystemEmail(
                    `העסק שלך כמעט מוכן`,
                    `
                    <h2 style="color: #0f172a; margin-top: 0;">אנחנו מחכים לך...</h2>
                    <p>ראינו שהתחלת לרשום את העסק <strong>"${business.name}"</strong>, אבל עצרת רגע לפני הסוף.</p>
                    
                    <div style="background-color: #fffbeb; border: 1px solid #fcd34d; border-radius: 8px; padding: 20px; margin: 20px 0; text-align: center;">
                        <h3 style="color: #b45309; margin: 0;">נשארו רק 2 נמענים! 🎯</h3>
                        <p style="color: #92400e; margin-top: 5px;">כבר הזנת 5 מתוך 7 הנדרשים. עוד מאמץ קטן והעסק באוויר.</p>
                    </div>
                    `,
                    { text: 'השלם את הרישום עכשיו 🚀', url: dashboardUrl, color: '#14b8a6' } // טורקיז (עידוד חיובי)
                )
            }
        ];

        const results = [];

        // שליחת כל הטמפלייטים בלולאה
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