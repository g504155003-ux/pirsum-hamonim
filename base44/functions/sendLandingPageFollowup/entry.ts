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

    // שלוף את כל רשומות המייל שכבר נשלחו כמייל המשך לדפי נחיתה
    const allFollowups = await base44.asServiceRole.entities.AdminEmail.filter({
      description: 'landing_page_followup'
    });
    const followedUpBusinessIds = new Set(allFollowups.map(e => e.business_id).filter(Boolean));

    // שלוף עסקים פעילים
    const activeBusinesses = await base44.asServiceRole.entities.Business.filter({ is_active: true });

    let sentCount = 0;
    let skippedCount = 0;
    const results = [];

    for (const business of activeBusinesses) {
      // דלג אם כבר נשלח מייל המשך
      if (followedUpBusinessIds.has(business.id)) {
        skippedCount++;
        continue;
      }

      // דלג אם אין תאריך אישור
      if (!business.current_month_start_date) continue;

      // חשב ימים מאז האישור
      const approvalDate = new Date(business.current_month_start_date + 'T00:00:00');
      const daysSinceApproval = Math.floor((todayDate - approvalDate) / (1000 * 60 * 60 * 24));

      // רק עסקים שאושרו לפני 2-7 ימים (מכסה גם דחיית שישי/שבת)
      if (daysSinceApproval < 2 || daysSinceApproval > 7) continue;

      // בדוק אם לעסק יש דפי נחיתה
      const landingPages = await base44.asServiceRole.entities.LandingPage.filter({ business_id: business.id });
      if (landingPages.length > 0 || business.landing_page_config) {
        // סמן כנשלח בלי לשלוח
        await base44.asServiceRole.entities.AdminEmail.create({
          business_id: business.id,
          business_name: business.name,
          to_email: business.owner_email || '',
          subject: 'landing_page_followup (skipped — has landing pages)',
          email_type: 'message',
          description: 'landing_page_followup',
          sent_at: new Date().toISOString(),
        }).catch(() => {});
        followedUpBusinessIds.add(business.id);
        skippedCount++;
        continue;
      }

      // קבל את כתובת המייל של בעל העסק
      const ownerEmail = business.owner_email;
      if (!ownerEmail) continue;

      // בדוק רשימת הסרה
      const unsubscribed = await base44.asServiceRole.entities.UnsubscribeList.filter({ email: ownerEmail });
      if (unsubscribed.length > 0) continue;

      const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
      if (!RESEND_API_KEY) {
        return Response.json({ error: 'RESEND_API_KEY not configured' }, { status: 500 });
      }

      const origin = 'https://pirsum-hamonim.com';
      const followupHtml = `<!DOCTYPE html>
<html dir="rtl" lang="he">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin: 0; padding: 20px; background-color: #fffbeb; font-family: 'Heebo', 'Assistant', Arial, sans-serif;">
<div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
<div style="background: #fbc403; padding: 30px 20px; text-align: center;">
<div style="font-size:30px;font-weight:900;color:#11457a;letter-spacing:0.5px;font-family:'Assistant','Heebo',Arial,sans-serif;">מ׳חדש<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#4fbf26;margin-right:3px;vertical-align:top;"></span></div>
</div>
<div style="padding: 40px 30px; text-align: right; direction: rtl; color: #334155; font-size: 16px; line-height: 1.6;">
<h2 style="color: #11457a; margin-top: 0;">🎨 גלה את עורך דפי הנחיתה!</h2>
<p>שלום,</p>
<p>לפני יומיים אישרנו את העסק <strong>"${business.name}"</strong> לפרסום באתר. רצינו להכיר לך כלי חדש שכדאי לך להכיר:</p>
<div style="background: linear-gradient(135deg, #fffbeb 0%, #fbe7a1 100%); border: 2px solid #11457a; border-radius: 12px; padding: 22px; margin: 20px 0;">
<h3 style="color: #11457a; margin-top: 0;">עריכת דף נחיתה לעסק שלך</h3>
<p style="color: #334155; margin: 8px 0 0;">כעת תוכל לערוך את דף העסק כ<strong>דף נחיתה מעוצב</strong> — עם <strong>תבניות מוכנות</strong> או מהתחלה. אפשר גם להשתמש בו כ<strong>דף נחיתה עצמאי</strong>, ללא קשר לאתר.</p>
</div>
<div style="text-align: center; margin: 30px 0;">
<a href="${origin}/Dashboard" style="background: #11457a; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px;">כנס לעריכת דף הנחיתה</a>
</div>
<p>בהצלחה,<br>צוות מ׳חדש</p>
</div>
<div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
<p style="margin: 10px 0;"><a href="${origin}/unsubscribe?email=${encodeURIComponent(ownerEmail)}" style="color: #11457a; text-decoration: none; font-weight: 600;">הסרה מרשימת התפוצה</a></p>
<p style="margin: 5px 0 0 0;">© ${new Date().getFullYear()} כל הזכויות שמורות לקהילת העסקים</p>
</div>
</div>
</body>
</html>`;

      const emailData = {
        from: `צוות מ׳חדש <info@pirsum-hamonim.com>`,
        to: [ownerEmail],
        subject: `🎨 גלה כיצד לערוך דף נחיתה לעסק "${business.name}"`,
        html: followupHtml,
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
          subject: `🎨 גלה כיצד לערוך דף נחיתה לעסק "${business.name}"`,
          email_type: 'message',
          description: 'landing_page_followup',
          html_body: followupHtml,
          from_name: 'צוות מ׳חדש',
          reply_to: 'info@pirsum-hamonim.com',
          resend_email_id: data.id || '',
          sent_at: new Date().toISOString(),
        }).catch(() => {});
        sentCount++;
        results.push({ business: business.name, sent: true });
      } else {
        results.push({ business: business.name, sent: false, error: `Resend ${response.status}` });
      }
    }

    return Response.json({ success: true, sent: sentCount, skipped: skippedCount, results });
  } catch (error) {
    console.error('sendLandingPageFollowup error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});