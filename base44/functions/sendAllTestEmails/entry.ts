import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';
import { kicker, h1, h2, p, list, steps, button, notice, card, signature, C } from '../../shared/mchadashEmail.ts';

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
        html: [
            h1('מזל טוב! העסק שלך', 'אושר!'),
            p('שלום,'),
            p(`יש לנו חדשות מעולות! העסק שלך <strong>"${business.name}"</strong> אושר ועכשיו מופיע באתר "מ׳חדש".`),
            notice(list([
                'העסק שלך כעת גלוי לכל המבקרים באתר',
                'תוכל לערוך ולעדכן את פרטי העסק בכל עת',
                'המשך לשלוח פרסומים חודשיים כדי לשמור על העסק פעיל',
            ]), 'מה הלאה?', 'green'),
            button('https://pirsum-hamonim.com', 'כנס ללוח הבקרה שלך'),
            p('תודה שהצטרפת לקהילת "מ׳חדש"!'),
            signature('בהצלחה,<br>צוות מ׳חדש'),
        ].join('')
    },
    {
        name: "התראה 1 (נשארו 3 ימים)",
        subject: `⏰ התראה: נשארו 3 ימים לסיום הפרסום של "${business.name}"`,
        html: [
            kicker('התראת תזכורת'),
            h1('נשארו רק', '3 ימים!'),
            p('שלום,'),
            p(`זו תזכורת שחודש הפרסום של העסק שלך <strong>"${business.name}"</strong> מסתיים בקרוב.`),
            notice('כדי לשמור על העסק שלך פעיל, עליך לשלוח פרסום ל-7 נמענים חדשים.', 'נשארו רק 3 ימים!', 'yellow'),
            notice('חבל שהעסק לא ימשיך להיות גלוי באתר ויפסיד עוד צפיות ופוטנציאל ללקוחות חדשים.', `העסק שלך כבר קיבל ${business.view_count} צפיות!`, 'blue'),
            button('#', 'שלח פרסום עכשיו'),
        ].join('')
    },
    {
        name: "התראה 2 (פג תוקף)",
        subject: `🚨 דחוף: פרסום העסק "${business.name}" הסתיים`,
        html: [
            h1('פרסום העסק שלך הסתיים'),
            p('שלום,'),
            p(`חודש הפרסום של העסק <strong>"${business.name}"</strong> הסתיים.`),
            notice('לקוחות פוטנציאליים לא יכולים למצוא אותך כרגע.', 'העסק שלך אינו מופיע יותר באתר', 'red'),
            h2('איך אני מחזיר את העסק לאוויר?'),
            p('כדי להחזיר את העסק לאתר ולהמשיך לקבל חשיפה:'),
            steps([
                'היכנס ללוח הבקרה שלך',
                'שלח פרסום ל-7 נמענים חדשים',
                'העסק יחזור להיות פעיל ל-30 יום נוספים',
            ]),
            button('#', 'חזור לפרסום עכשיו!'),
        ].join('')
    },
    {
        name: "המלצה ללקוח (מהעסק)",
        subject: `${business.name} - המלצה על עסק מעולה`,
        html: [
            h1('שלום!'),
            p(`${business.name} חושב/ת שהעסק הזה יכול לעניין אותך:`),
            card(`<div style="font-size:20px;font-weight:800;color:${C.blue};margin:0 0 8px;">${business.name}</div>
                <div style="margin:0 0 8px;">${business.description}</div>
                <div style="font-size:14px;color:${C.muted};">${business.locations.join(', ')}</div>`),
            button('#', 'לחץ כאן לצפייה בעסק'),
            notice('"מ׳חדש" היא קהילה של עסקים חרדיים שמפרסמים אחד את השני.', 'מה זה "מ׳חדש"?', 'blue'),
        ].join('')
    },
    {
        name: "מייל דחיפה (Push)",
        subject: `🚀 סיים את רישום העסק "${business.name}" - רק 2 נמענים נותרו!`,
        html: [
            h1('העסק שלך כמעט', 'מוכן לפרסום!'),
            p('שלום,'),
            p(`ראינו שהתחלת לרשום את העסק <strong>"${business.name}"</strong> ב"מ׳חדש", אך טרם השלמת את התהליך.`),
            notice('כבר הזנת 5 מתוך 7 הנדרשים - כמעט שם!', 'נשארו רק 2 נמענים נוספים!', 'yellow'),
            button('#', 'השלם את הרישום עכשיו!'),
        ].join('')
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
                    from_name: "צוות מ׳חדש",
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