import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { isSendRestrictedToday } from '../../shared/sendRestrictions.ts';
import { createNotifPrefsToken } from '../../shared/notifPrefsToken.ts';
import { emailShell, h1, p, notice, button, signature } from '../../shared/mchadashEmail.ts';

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

      const html = emailShell({
        title: 'יש לך טיפ או מאמר לשתף?',
        preheader: 'מדור חדש באתר — טיפים, רעיונות ומאמרים מאת בעלי עסקים',
        unsubscribeUrl: `${origin}/unsubscribe?email=${encodeURIComponent(ownerEmail)}&t=${encodeURIComponent(unsubToken)}`,
        body: [
          h1('יש לך טיפ או מאמר', 'לשתף?'),
          p('פותחים מדור חדש באתר — טיפים, רעיונות ומאמרים מאת בעלי עסקים. שתף את הידע שלך והעסק שלך מקבל חשיפה מקצועית לאלפי גולשים.'),
          notice('כל טיפ או מאמר מתפרסם עם קרדיט לעסק שלך. גולשים קוראים, מכירים את המקצועיות שלך — ומגיעים אליך. חשיפה שנשארת לאורך זמן.', 'למה לכתוב?'),
          p('<strong>השב למייל הזה — ונפנה אותך לכתיבה</strong>', { center: true }),
          button('mailto:info@pirsum-hamonim.com?subject=מעוניין לכתוב טיפ/מאמר', 'השב עכשיו ונתחיל'),
          signature('בהצלחה,<br>צוות מ׳חדש'),
          notice('פשוט השיבו למייל זה עם הרעיון שלכם — ונסביר בדיוק איפה ואיך לכתוב.', undefined, 'blue'),
        ].join(''),
      });

      const emailData = {
        from: `צוות מ׳חדש <info@pirsum-hamonim.com>`,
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

      await new Promise(resolve => setTimeout(resolve, 250));
    }

    return Response.json({ success: true, sent: sentCount, skipped: skippedCount, results });
  } catch (error) {
    console.error('sendArticleTipFollowup error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});