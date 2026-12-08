import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { isAdminOrService } from '../../shared/authGuards.ts';
import { escapeHtml } from '../../shared/escapeHtml.ts';

// דוגמאות של חמשת מיילי ההמשך לעסק חדש, נשלחות לכתובת אחת בלבד (מנהל/מערכת). הנוסחים מועתקים מפונקציות השליחה.
const GUIDE_VIDEO_POSTER_URL = 'https://media.base44.com/images/public/68bc9c6dd094981d49282e0d/f73415a93_Screenshot2026-09-15021042.png';
type Tpl = (business: any, origin: string, ownerEmail: string, unsubToken: string) => string;
const TEMPLATES: Array<{ subject: Tpl; html: Tpl }> = [
  {
    subject: (business) => `🎨 גלה כיצד לערוך דף נחיתה לעסק "${business.name}"`,
    html: (business, origin, ownerEmail, unsubToken) => `<!DOCTYPE html>
<html dir="rtl" lang="he">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 20px; background-color: #f1f5f9; font-family: 'Heebo', 'Assistant', Arial, sans-serif;">
<div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
<div style="background: linear-gradient(to bottom right, #1a1a1a, #000000); padding: 30px 20px; text-align: center;">
<div style="color: white; font-size: 24px; font-weight: 800;">פרסום המונים</div>
</div>
<div style="padding: 40px 30px; text-align: right; direction: rtl; color: #334155; font-size: 16px; line-height: 1.6;">
<h2 style="color: #0d9488; margin-top: 0;">🎨 גלה את עורך דפי הנחיתה!</h2>
<p>שלום,</p>
<p>לפני יומיים אישרנו את העסק <strong>"${business.name}"</strong> לפרסום באתר. רצינו להכיר לך כלי חדש שכדאי לך להכיר:</p>
<div style="background: linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%); border: 2px solid #14b8a6; border-radius: 12px; padding: 22px; margin: 20px 0;">
<h3 style="color: #0f766e; margin-top: 0;">עריכת דף נחיתה לעסק שלך</h3>
<p style="color: #334155; margin: 8px 0 0;">כעת תוכל לערוך את דף העסק כ<strong>דף נחיתה מעוצב</strong> — עם <strong>תבניות מוכנות</strong> או מהתחלה. אפשר גם להשתמש בו כ<strong>דף נחיתה עצמאי</strong>, ללא קשר לאתר.</p>
</div>
<div style="text-align: center; margin: 30px 0;">
<a href="${origin}/my-business/${encodeURIComponent(business.id)}/landing-pages" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px;">כנס לעריכת דף הנחיתה</a>
</div>
<p>בהצלחה,<br>צוות פרסום המונים</p>
</div>
<div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
<p style="margin: 10px 0;"><a href="${origin}/unsubscribe?email=${encodeURIComponent(ownerEmail)}" style="color: #14b8a6; text-decoration: none; font-weight: 600;">הסרה מרשימת התפוצה</a></p>
<p style="margin: 5px 0 0 0;">© ${new Date().getFullYear()} כל הזכויות שמורות לקהילת העסקים</p>
</div>
</div>
</body>
</html>`
  },
  {
    subject: (business) => `⭐ רק 6 עסקים ב"המומלצים ביותר" — העסק שלך בפנים?`,
    html: (business, origin, ownerEmail, unsubToken) => `<!DOCTYPE html>
<html dir="rtl" lang="he">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 20px; background-color: #f1f5f9; font-family: 'Heebo', 'Assistant', Arial, sans-serif;">
<div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
<div style="background: linear-gradient(to bottom right, #1a1a1a, #000000); padding: 30px 20px; text-align: center;">
<div style="color: white; font-size: 24px; font-weight: 800;">פרסום המונים</div>
</div>
<div style="padding: 40px 30px; text-align: right; direction: rtl; color: #334155; font-size: 16px; line-height: 1.6;">
<h2 style="color: #0d9488; margin-top: 0;">רק 6 עסקים מופיעים ב"המומלצים ביותר"</h2>
<p>שלום,</p>
<p>בעמוד הבית, תחת הכותרת <strong>"המומלצים ביותר"</strong>, מופיעים רק <strong>ששת העסקים עם הכי הרבה המלצות</strong> — זה המקום הראשון שכל לקוח רואה.</p>
<div style="background: linear-gradient(135deg, #fefce8 0%, #fef9c3 100%); border: 2px solid #eab308; border-radius: 12px; padding: 22px; margin: 20px 0;">
<h3 style="color: #854d0e; margin-top: 0;">לקוחות מחפשים עסקים עם המלצות</h3>
<p style="color: #334155; margin: 8px 0 0;">לקוח חדש בוחר עסק לפי ההמלצות של לקוחות מרוצים. ככל שתאסוף יותר המלצות — כך תעלה לטופ 6 ותגיע לעיני יותר לקוחות. בקש מכל לקוח מרוצה המלצה קצרה, והיא תתפרסם בדף העסק שלך לעיני כל הגולשים.</p>
</div>
<div style="text-align: center; margin: 30px 0;">
<a href="${origin}/my-business/${encodeURIComponent(business.id)}/send" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px;">בקשת המלצה מלקוחות</a>
</div>
<p>בהצלחה,<br>צוות פרסום המונים</p>
</div>
<div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
<p style="margin: 10px 0;"><a href="${origin}/unsubscribe?email=${encodeURIComponent(ownerEmail)}" style="color: #14b8a6; text-decoration: none; font-weight: 600;">הסרה מרשימת התפוצה</a></p>
<p style="margin: 5px 0 0 0;">© ${new Date().getFullYear()} כל הזכויות שמורות לקהילת העסקים</p>
</div>
</div>
</body>
</html>`
  },
  {
    subject: (business) => `🚀 כל שליחה מקדמת את העסק "${business.name}" למקום גבוה יותר`,
    html: (business, origin, ownerEmail, unsubToken) => `<!DOCTYPE html>
<html dir="rtl" lang="he">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 20px; background-color: #f1f5f9; font-family: 'Heebo', 'Assistant', Arial, sans-serif;">
<div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
<div style="background: linear-gradient(to bottom right, #1a1a1a, #000000); padding: 30px 20px; text-align: center;">
<div style="color: white; font-size: 24px; font-weight: 800;">פרסום המונים</div>
</div>
<div style="padding: 40px 30px; text-align: right; direction: rtl; color: #334155; font-size: 16px; line-height: 1.6;">
<h2 style="color: #0d9488; margin-top: 0;">🚀 כל שליחה מקדמת את העסק שלך</h2>
<p>שלום,</p>
<p>רצינו להכיר לך עוד דרך פשוטה וחינמית להגדיל את החשיפה של העסק <strong>"${business.name}"</strong> ולהגיע ללקוחות חדשים:</p>
<div style="background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); border: 2px solid #3b82f6; border-radius: 12px; padding: 22px; margin: 20px 0;">
<h3 style="color: #1e40af; margin-top: 0;">שליחת מיילים פרסומיים ובקשת המלצות — ישירות מהאתר</h3>
<p style="color: #334155; margin: 8px 0 0;">מתוך האתר תוכל לשלוח <strong>מיילים מעוצבים ופרסומיים</strong> ללקוחות שלך, או לבקש מהם <strong>המלצה על העסק</strong>. אפשר גם לקבל <strong>קישור לשליחה דרך הוואטסאפ</strong>, כדי לשתף את העסק שלך בקלות עם כמה שיותר אנשים.</p>
</div>
<div style="background: linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%); border: 2px solid #14b8a6; border-radius: 12px; padding: 22px; margin: 20px 0;">
<h3 style="color: #0f766e; margin-top: 0;">כל שליחה וכל לחיצה — מקדמת את העסק שלך</h3>
<p style="color: #334155; margin: 8px 0 0;">כל שליחת מייל או לחיצה של משתמש חדש על הקישור שלך, <strong>מקדמת את העסק למקום גבוה יותר</strong> בעמוד הבית ובעמוד הקטגוריה שלך. ככל שתהיה פעיל יותר בשליחות — כך העסק שלך יקבל <strong>יותר חשיפה ללקוחות פוטנציאליים</strong> שמחפשים בדיוק את השירות שלך.</p>
</div>
<h3 style="color: #0f172a; margin: 28px 0 10px;">🎬 צפו בסרטון ההדרכה הקצר</h3>
<div style="text-align: center; margin: 0 0 30px;">
<a href="${origin}/VideoGuide" style="text-decoration: none; display: block; max-width: 500px; margin: 0 auto;">
<div style="position: relative; border-radius: 12px; overflow: hidden; box-shadow: 0 6px 20px rgba(0,0,0,0.15);">
<img src="${GUIDE_VIDEO_POSTER_URL}" alt="צפו בסרטון ההדרכה" width="500" style="display: block; width: 100%; height: auto; border: 0;">
<div style="position: absolute; top: 50%; left: 50%; margin-top: -34px; margin-left: -34px; width: 68px; height: 68px; background: #0d9488; border: 3px solid #ffffff; border-radius: 50%; box-shadow: 0 4px 16px rgba(0,0,0,0.35); text-align: center; line-height: 62px; font-size: 24px; color: #ffffff;">▶</div>
</div>
</a>
<p style="color: #475569; font-size: 15px; margin: 12px 0 0;">לחיצה על התמונה תפתח את עמוד ההדרכות באתר</p>
</div>
<div style="text-align: center; margin: 30px 0;">
<a href="${origin}/my-business/${encodeURIComponent(business.id)}/send/email" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px;">שלח פרסום עכשיו</a>
</div>
<p>בהצלחה,<br>צוות פרסום המונים</p>
<p style="background: #f8fafc; border-right: 4px solid #14b8a6; padding: 12px 16px; border-radius: 8px; margin-top: 20px; font-size: 15px; color: #475569;">יש לכם שאלה או משהו לא ברור? פשוט השיבו למייל זה ונשמח לעמוד לרשותכם ולענות על כל דבר. 😊</p>
</div>
<div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
<p style="margin: 10px 0;"><a href="${origin}/unsubscribe?email=${encodeURIComponent(ownerEmail)}&t=${encodeURIComponent(unsubToken)}" style="color: #14b8a6; text-decoration: none; font-weight: 600;">הסרה מרשימת התפוצה</a></p>
<p style="margin: 5px 0 0 0;">© ${new Date().getFullYear()} כל הזכויות שמורות לקהילת העסקים</p>
</div>
</div>
</body>
</html>`
  },
  {
    subject: (business) => `🎁 יש לך מבצע? תנו ללקוחות של "${business.name}" לדעת עליו`,
    html: (business, origin, ownerEmail, unsubToken) => `<!DOCTYPE html>
<html dir="rtl" lang="he">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 20px; background-color: #f1f5f9; font-family: 'Heebo', 'Assistant', Arial, sans-serif;">
<div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
<div style="background: linear-gradient(to bottom right, #1a1a1a, #000000); padding: 30px 20px; text-align: center;">
<div style="color: white; font-size: 24px; font-weight: 800;">פרסום המונים</div>
</div>
<div style="padding: 40px 30px; text-align: right; direction: rtl; color: #334155; font-size: 16px; line-height: 1.6;">
<h2 style="color: #0d9488; margin-top: 0;">🎁 יש לך מבצע?</h2>
<p>פרסם אותו בכמה לחיצות דרך <strong>'פרסם מבצע'</strong> באיזור האישי — והעסק עולה לראש עמוד הבית.</p>
<div style="background: linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%); border: 2px solid #14b8a6; border-radius: 12px; padding: 22px; margin: 20px 0;">
<h3 style="color: #0f766e; margin-top: 0;">⭐ המבצעים הכי מעודכנים — בראש העמוד</h3>
<p style="color: #334155; margin: 8px 0 0;">6 העסקים עם המבצעים המעודכנים ביותר מופיעים בראש עמוד הבית. לקוחות אוהבים מבצעים — ככל שתעדכן, כך תעלה גבוה יותר ותקבל חשיפה גבוהה.</p>
</div>
<div style="background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); border: 2px solid #3b82f6; border-radius: 12px; padding: 22px; margin: 20px 0;">
<h3 style="color: #1e40af; margin-top: 0;">📩 וגם בניוזלטר המבצעים</h3>
<p style="color: #334155; margin: 8px 0 0;">כל מבצע נשלח אוטומטית בניוזלטר לכל רשימת התפוצה. מבצע אחד = חשיפה בשני מקומות חמים.</p>
</div>
<p style="font-size: 18px; font-weight: 800; color: #0d9488; text-align: center; margin: 6px 0 0;">יותר חשיפה = יותר לקוחות ✅</p>
<div style="text-align: center; margin: 30px 0;">
<a href="${origin}/my-business/${encodeURIComponent(business.id)}/promo" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px;">פרסום מבצע באיזור האישי</a>
</div>
<p>בהצלחה,<br>צוות פרסום המונים</p>
<p style="background: #f8fafc; border-right: 4px solid #14b8a6; padding: 12px 16px; border-radius: 8px; margin-top: 20px; font-size: 15px; color: #475569;">יש לכם שאלה או משהו לא ברור? פשוט השיבו למייל זה ונשמח לעמוד לרשותכם ולענות על כל דבר. 😊</p>
</div>
<div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
<p style="margin: 10px 0;"><a href="${origin}/unsubscribe?email=${encodeURIComponent(ownerEmail)}&t=${encodeURIComponent(unsubToken)}" style="color: #14b8a6; text-decoration: none; font-weight: 600;">הסרה מרשימת התפוצה</a></p>
<p style="margin: 5px 0 0 0;">© ${new Date().getFullYear()} כל הזכויות שמורות לקהילת העסקים</p>
</div>
</div>
</body>
</html>`
  },
  {
    subject: (business) => `✍️ יש לך טיפ או מאמר לשתף עם הגולשים?`,
    html: (business, origin, ownerEmail, unsubToken) => `<!DOCTYPE html>
<html dir="rtl" lang="he">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 20px; background-color: #f1f5f9; font-family: 'Heebo', 'Assistant', Arial, sans-serif;">
<div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
<div style="background: linear-gradient(to bottom right, #1a1a1a, #000000); padding: 30px 20px; text-align: center;">
<div style="color: white; font-size: 24px; font-weight: 800;">פרסום המונים</div>
</div>
<div style="padding: 40px 30px; text-align: right; direction: rtl; color: #334155; font-size: 16px; line-height: 1.6;">
<h2 style="color: #0d9488; margin-top: 0;">✍️ יש לך טיפ או מאמר לשתף?</h2>
<h3 style="color: #0f172a; margin: 18px 0 8px; font-size: 19px;">פותחים מדור חדש באתר</h3>
<p style="margin: 0;">בעל העסק ${escapeHtml(business.name)}, אנו פותחים מדור חדש באתר — טיפים, רעיונות ומאמרים מאת בעלי עסקים. שתף את הידע שלך והעסק שלך מקבל חשיפה מקצועית לאלפי גולשים.</p>
<div style="background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); border: 2px solid #f59e0b; border-radius: 12px; padding: 22px; margin: 20px 0;">
<h3 style="color: #b45309; margin-top: 0;">💡 למה לכתוב?</h3>
<p style="color: #334155; margin: 8px 0 0;">כל טיפ או מאמר מתפרסם עם קרדיט לעסק שלך. גולשים קוראים, מכירים את המקצועיות שלך — ומגיעים אליך. חשיפה שנשארת לאורך זמן.</p>
</div>
<p style="font-size: 18px; font-weight: 800; color: #0d9488; text-align: center; margin: 6px 0 0;">כותבים ישירות באיזור האישי ✅</p>
<div style="text-align: center; margin: 24px 0;">
<a href="${origin}/MyArticles?businessId=${encodeURIComponent(business.id)}" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 17px;">כתוב מאמר או טיפ</a>
</div>
<p>בהצלחה,<br>צוות פרסום המונים</p>
<p style="background: #f8fafc; border-right: 4px solid #14b8a6; padding: 12px 16px; border-radius: 8px; margin-top: 20px; font-size: 15px; color: #475569;">יש שאלה? אפשר להשיב למייל זה ונעזור. 😊</p>
</div>
<div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
<p style="margin: 10px 0;"><a href="${origin}/unsubscribe?email=${encodeURIComponent(ownerEmail)}&t=${encodeURIComponent(unsubToken)}" style="color: #14b8a6; text-decoration: none; font-weight: 600;">הסרה מרשימת התפוצה</a></p>
<p style="margin: 5px 0 0 0;">© ${new Date().getFullYear()} כל הזכויות שמורות לקהילת העסקים</p>
</div>
</div>
</body>
</html>`
  },
];

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    if (!(await isAdminOrService(base44))) return Response.json({ error: 'Unauthorized' }, { status: 403 });
    const { sample_to, business_id } = await req.json();
    if (!sample_to) return Response.json({ error: 'sample_to required' }, { status: 400 });
    const found = business_id ? await base44.asServiceRole.entities.Business.filter({ id: String(business_id) }) : [];
    const business = found[0] || { id: 'SAMPLE_BUSINESS_ID', name: 'העסק לדוגמה' };
    const origin = 'https://pirsum-hamonim.com';
    const results = [];
    for (let i = 0; i < TEMPLATES.length; i++) {
      const t = TEMPLATES[i];
      const res = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
        to: String(sample_to),
        subject: `[דוגמה ${i + 1}/5] ` + t.subject(business, origin, sample_to, 'sample'),
        html: t.html(business, origin, sample_to, 'sample'),
        from_name: 'צוות פרסום המונים'
      });
      results.push({ n: i + 1, ok: res?.data?.success ?? null });
      await new Promise((r) => setTimeout(r, 1500));
    }
    return Response.json({ success: true, results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});
