import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { isSendRestrictedToday } from '../../shared/sendRestrictions.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const nowUtc = new Date();
    const now = new Date(nowUtc.toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' }));
    const dayOfWeek = now.getDay(); // 0=Sun, 5=Fri, 6=Sat

    // בדיקה מרכזית של ימי איסור שליחה — יידחה להרצה הבאה
    if (await isSendRestrictedToday(base44)) {
      return Response.json({ success: true, message: 'יום איסור שליחה — לא נשלח', sent: 0 });
    }

    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const todayDate = new Date(todayStr + 'T00:00:00');

    // שלוף את כל המיילים שנשלחו כמייל המשך לדפי נחיתה (לא כולל skipped)
    const allFollowups = await base44.asServiceRole.entities.AdminEmail.filter({
      description: 'landing_page_followup'
    });
    // רק מיילים שנשלחו בפועל (יש להם resend_email_id או html_body)
    const sentFollowups = allFollowups.filter(e => e.html_body || e.resend_email_id);
    // מפה: business_id → תאריך שליחת מייל ההמשך הראשון
    const followupByBusiness = new Map();
    for (const e of sentFollowups) {
      if (!e.business_id) continue;
      const sentDate = new Date(e.sent_at);
      if (isNaN(sentDate.getTime())) continue;
      if (!followupByBusiness.has(e.business_id) || sentDate < followupByBusiness.get(e.business_id)) {
        followupByBusiness.set(e.business_id, sentDate);
      }
    }

    // שלוף את כל המיילים שכבר נשלחו כמייל המלצות
    const allRecFollowups = await base44.asServiceRole.entities.AdminEmail.filter({
      description: 'recommendations_followup'
    });
    const recFollowedUpBusinessIds = new Set(allRecFollowups.map(e => e.business_id).filter(Boolean));

    // שלוף רשימת הסרה מראש
    const unsubscribed = await base44.asServiceRole.entities.UnsubscribeList.filter({});
    const unsubscribedEmails = new Set(unsubscribed.map(u => u.email?.toLowerCase()).filter(Boolean));

    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    if (!RESEND_API_KEY) {
      return Response.json({ error: 'RESEND_API_KEY not configured' }, { status: 500 });
    }

    const origin = 'https://pirsum-hamonim.com';
    let sentCount = 0;
    let skippedCount = 0;
    const results = [];

    // עבור על כל עסק שקיבל מייל המשך דפי נחיתה
    for (const [businessId, followupSentDate] of followupByBusiness.entries()) {
      // דלג אם כבר נשלח מייל המלצות
      if (recFollowedUpBusinessIds.has(businessId)) {
        skippedCount++;
        continue;
      }

      // חשב ימים מאז שליחת מייל ההמשך הראשון
      const daysSinceFollowup = Math.floor((todayDate - new Date(followupSentDate.toDateString())) / (1000 * 60 * 60 * 24));

      // רק עסקים שקיבלו מייל המשך לפני 3-10 ימים (מכסה גם דחיית שישי/שבת)
      if (daysSinceFollowup < 3 || daysSinceFollowup > 10) continue;

      // שלוף את העסק
      const businesses = await base44.asServiceRole.entities.Business.filter({ id: businessId });
      const business = businesses[0];
      if (!business) continue;

      const ownerEmail = business.owner_email;
      if (!ownerEmail) continue;

      // דלג אם ברשימת הסרה
      if (unsubscribedEmails.has(ownerEmail.toLowerCase())) continue;

      // כיבוי התראות — אם בעל העסק כיבה מיילי המלצות או את המתג הראשי, דלג
      if (business.notif_master_enabled === false || business.notif_recommendation_pending === false) continue;

      const recHtml = `<!DOCTYPE html>
<html dir="rtl" lang="he">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 20px; background-color: #f1f5f9; font-family: 'Heebo', 'Assistant', Arial, sans-serif;">
<div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
<div style="background: linear-gradient(to bottom right, #1a1a1a, #000000); padding: 30px 20px; text-align: center;">
<div style="color: white; font-size: 24px; font-weight: 800;">פרסום המונים</div>
</div>
<div style="padding: 40px 30px; text-align: right; direction: rtl; color: #334155; font-size: 16px; line-height: 1.6;">
<h2 style="color: #0d9488; margin-top: 0;">⭐ לקוחות מרוצים = יותר לקוחות חדשים</h2>
<p>שלום,</p>
<p>רצינו לשתף אותך בכלי נוסף שיכול לסייע לעסק <strong>"${business.name}"</strong> לגדול ולהתרחב:</p>
<div style="background: linear-gradient(135deg, #fefce8 0%, #fef9c3 100%); border: 2px solid #eab308; border-radius: 12px; padding: 22px; margin: 20px 0;">
<h3 style="color: #854d0e; margin-top: 0;">הוספת המלצות מלקוחות מרוצים</h3>
<p style="color: #334155; margin: 8px 0 0;">כעת תוכל להוסיף <strong>המלצות מלקוחות</strong> ישירות לדף העסק או לדף הנחיתה שלך. כשלקוחות מרוצים משתפים את החוויה שלהם, זה בונה אמון ויוצר עניין אצל לקוחות פוטנציאליים — שרואים שאחרים כבר נהנו מהשירות שלך וגם הם רוצים להצטרף.</p>
</div>
<p>מחקרים מראים שעסקים עם המלצות מלקוחות זוכים לפניות רבות יותר, כי אנשים סומכים על חוויות אמיתיות של לקוחות אחרים הרבה יותר מאשר על פרסומת רגילה. ככל שתהיו לכם יותר המלצות, כך יותר אנשים ירצו להיות הלקוחות שלכם.</p>
<p>התהליך פשוט: הלקוחות המרוצים שלך כותבים המלצה קצרה, והיא מתפרסמת בדף העסק או בדף הנחיתה שלך — לעיני כל הגולשים.</p>
<div style="text-align: center; margin: 30px 0;">
<a href="${origin}/Dashboard" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px;">הוספת המלצות לעסק</a>
</div>
<p>בהצלחה,<br>צוות פרסום המונים</p>
<p style="background: #f8fafc; border-right: 4px solid #14b8a6; padding: 12px 16px; border-radius: 8px; margin-top: 20px; font-size: 15px; color: #475569;">יש לכם שאלה או משהו לא ברור? פשוט השיבו למייל זה ונשמח לעמוד לרשותכם ולענות על כל דבר. 😊</p>
</div>
<div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
<p style="margin: 10px 0;"><a href="${origin}/unsubscribe?email=${encodeURIComponent(ownerEmail)}" style="color: #14b8a6; text-decoration: none; font-weight: 600;">הסרה מרשימת התפוצה</a></p>
<p style="margin: 5px 0 0 0;">© ${new Date().getFullYear()} כל הזכויות שמורות לקהילת העסקים</p>
</div>
</div>
</body>
</html>`;

      const emailData = {
        from: `צוות פרסום המונים <info@pirsum-hamonim.com>`,
        to: [ownerEmail],
        subject: `⭐ לקוחות מרוצים = יותר לקוחות חדשים — לעסק "${business.name}"`,
        html: recHtml,
        reply_to: ['info@pirsum-hamonim.com']
      };

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(emailData)
      });

      if (response.ok) {
        const data = await response.json();
        await base44.asServiceRole.entities.AdminEmail.create({
          business_id: business.id,
          business_name: business.name,
          to_email: ownerEmail,
          subject: `⭐ לקוחות מרוצים = יותר לקוחות חדשים — לעסק "${business.name}"`,
          email_type: 'message',
          description: 'recommendations_followup',
          html_body: recHtml,
          from_name: 'צוות פרסום המונים',
          reply_to: 'info@pirsum-hamonim.com',
          resend_email_id: data.id || '',
          sent_at: new Date().toISOString(),
        }).catch(() => {});
        sentCount++;
        results.push({ business: business.name, sent: true });
      } else {
        results.push({ business: business.name, sent: false, error: `Resend ${response.status}` });
      }

      // השהייה קצרה בין מיילים לכיבוד מגבלות Resend
      await new Promise(resolve => setTimeout(resolve, 250));
    }

    return Response.json({ success: true, sent: sentCount, skipped: skippedCount, results });
  } catch (error) {
    console.error('sendRecommendationsFollowup error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});