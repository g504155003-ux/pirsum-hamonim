import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { isSendRestrictedToday } from '../../shared/sendRestrictions.ts';
import { createNotifPrefsToken } from '../../shared/notifPrefsToken.ts';
import { escapeHtml } from '../../shared/escapeHtml.ts';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') {
      return Response.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // בדיקה מרכזית של ימי איסור שליחה — יידחה להרצה הבאה
    if (await isSendRestrictedToday(base44)) {
      return Response.json({ success: true, message: 'יום איסור שליחה — לא נשלח', sent: 0 });
    }

    const nowUtc = new Date();
    const now = new Date(nowUtc.toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' }));
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const todayDate = new Date(todayStr + 'T00:00:00');

    // שלוף את כל המיילים שנשלחו כמייל פרסום מבצע
    const allSaleFollowups = await base44.asServiceRole.entities.AdminEmail.filter({
      description: 'sale_followup'
    });
    const sentSaleFollowups = allSaleFollowups.filter(e => e.html_body || e.resend_email_id);
    const saleFollowupByBusiness = new Map();
    for (const e of sentSaleFollowups) {
      if (!e.business_id) continue;
      const sentDate = new Date(e.sent_at);
      if (isNaN(sentDate.getTime())) continue;
      if (!saleFollowupByBusiness.has(e.business_id) || sentDate < saleFollowupByBusiness.get(e.business_id)) {
        saleFollowupByBusiness.set(e.business_id, sentDate);
      }
    }

    // שלוף את כל המיילים שכבר נשלחו כמייל טיפ/מאמר
    const allTipFollowups = await base44.asServiceRole.entities.AdminEmail.filter({
      description: 'article_tip_followup'
    });
    const tipFollowedUpBusinessIds = new Set(allTipFollowups.map(e => e.business_id).filter(Boolean));

    // רשימת הסרה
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

    for (const [businessId, saleSentDate] of saleFollowupByBusiness.entries()) {
      if (tipFollowedUpBusinessIds.has(businessId)) {
        skippedCount++;
        continue;
      }

      const daysSinceSale = Math.floor((todayDate - new Date(saleSentDate.toDateString())) / (1000 * 60 * 60 * 24));

      // רק עסקים שקיבלו מייל מבצע לפני 3-10 ימים
      if (daysSinceSale < 3 || daysSinceSale > 10) continue;

      const businesses = await base44.asServiceRole.entities.Business.filter({ id: businessId });
      const business = businesses[0];
      if (!business) continue;

      const ownerEmail = business.owner_email;
      if (!ownerEmail) continue;

      if (unsubscribedEmails.has(ownerEmail.toLowerCase())) continue;

      // כיבוי התראות — מתג ראשי או מתג תזכורות קידום
      if (business.notif_master_enabled === false || business.notif_promotion_reminders === false) continue;

      const unsubToken = await createNotifPrefsToken(ownerEmail);

      const subject = `✍️ יש לך טיפ או מאמר לשתף עם הגולשים?`;

      const html = `<!DOCTYPE html>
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
<p style="font-size: 18px; font-weight: 800; color: #0d9488; text-align: center; margin: 6px 0 0;">השב למייל הזה — ונפנה אותך לכתיבה ✅</p>
<div style="text-align: center; margin: 24px 0;">
<a href="mailto:info@pirsum-hamonim.com?subject=מעוניין לכתוב טיפ/מאמר" style="background: #0d9488; color: white; padding: 14px 28px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 17px;">השב עכשיו ונתחיל</a>
</div>
<p>בהצלחה,<br>צוות פרסום המונים</p>
<p style="background: #f8fafc; border-right: 4px solid #14b8a6; padding: 12px 16px; border-radius: 8px; margin-top: 20px; font-size: 15px; color: #475569;">פשוט השיבו למייל זה עם הרעיון שלכם — ונסביר בדיוק איפה ואיך לכתוב. 😊</p>
</div>
<div style="background-color: #f8fafc; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
<p style="margin: 10px 0;"><a href="${origin}/unsubscribe?email=${encodeURIComponent(ownerEmail)}&t=${encodeURIComponent(unsubToken)}" style="color: #14b8a6; text-decoration: none; font-weight: 600;">הסרה מרשימת התפוצה</a></p>
<p style="margin: 5px 0 0 0;">© ${new Date().getFullYear()} כל הזכויות שמורות לקהילת העסקים</p>
</div>
</div>
</body>
</html>`;

      const emailData = {
        from: `צוות פרסום המונים <info@pirsum-hamonim.com>`,
        to: [ownerEmail],
        subject: subject,
        html: html,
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
          subject: subject,
          email_type: 'message',
          description: 'article_tip_followup',
          html_body: html,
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

      await new Promise(resolve => setTimeout(resolve, 250));
    }

    return Response.json({ success: true, sent: sentCount, skipped: skippedCount, results });
  } catch (error) {
    console.error('sendArticleTipFollowup error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});