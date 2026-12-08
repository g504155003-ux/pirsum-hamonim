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

    // שלוף את כל המיילים שנשלחו כמייל קידום עסקים (בפועל — עם html_body)
    const allPromoFollowups = await base44.asServiceRole.entities.AdminEmail.filter({
      description: 'promotion_followup'
    });
    const sentPromoFollowups = allPromoFollowups.filter(e => e.html_body || e.resend_email_id);
    // מפה: business_id → תאריך שליחת מייל הקידום (המוקדם ביותר)
    const promoFollowupByBusiness = new Map();
    for (const e of sentPromoFollowups) {
      if (!e.business_id) continue;
      const sentDate = new Date(e.sent_at);
      if (isNaN(sentDate.getTime())) continue;
      if (!promoFollowupByBusiness.has(e.business_id) || sentDate < promoFollowupByBusiness.get(e.business_id)) {
        promoFollowupByBusiness.set(e.business_id, sentDate);
      }
    }

    // שלוף את כל המיילים שכבר נשלחו כמייל פרסום מבצע
    const allSaleFollowups = await base44.asServiceRole.entities.AdminEmail.filter({
      description: 'sale_followup'
    });
    const saleFollowedUpBusinessIds = new Set(allSaleFollowups.map(e => e.business_id).filter(Boolean));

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

    // עבור על כל עסק שקיבל מייל קידום עסקים
    for (const [businessId, promoSentDate] of promoFollowupByBusiness.entries()) {
      // דלג אם כבר נשלח מייל פרסום מבצע
      if (saleFollowedUpBusinessIds.has(businessId)) {
        skippedCount++;
        continue;
      }

      // חשב ימים מאז שליחת מייל הקידום
      const daysSincePromo = Math.floor((todayDate - new Date(promoSentDate.toDateString())) / (1000 * 60 * 60 * 24));

      // רק עסקים שקיבלו מייל קידום לפני 3-10 ימים (מכסה גם דחיית ימי איסור)
      if (daysSincePromo < 3 || daysSincePromo > 10) continue;

      // שלוף את העסק
      const businesses = await base44.asServiceRole.entities.Business.filter({ id: businessId });
      const business = businesses[0];
      if (!business) continue;

      const ownerEmail = business.owner_email;
      if (!ownerEmail) continue;

      // דלג אם ברשימת הסרה
      if (unsubscribedEmails.has(ownerEmail.toLowerCase())) continue;

      // כיבוי התראות — אם בעל העסק כיבה תזכורות קידום או את המתג הראשי, דלג
      if (business.notif_master_enabled === false || business.notif_promotion_reminders === false) continue;

      // דלג על עסקים עם מבצע פעיל — תמונה זמנית שעוד לא פגה
      if (business.temporary_image_url && business.temporary_image_expiry_date &&
          new Date(business.temporary_image_expiry_date) > now) {
        skippedCount++;
        continue;
      }

      // טוקן חתום לקישור ההסרה — מאפשר לבעל העסק לנהל העדפות מהקישור ללא התחברות
      const unsubToken = await createNotifPrefsToken(ownerEmail);

      const subject = `🎁 יש לך מבצע? תנו ללקוחות של "${business.name}" לדעת עליו`;

      const saleHtml = emailShell({
        title: 'יש לך מבצע?',
        preheader: 'פרסם אותו בכמה לחיצות — והעסק עולה לראש עמוד הבית',
        unsubscribeUrl: `${origin}/unsubscribe?email=${encodeURIComponent(ownerEmail)}&t=${encodeURIComponent(unsubToken)}`,
        body: [
          h1('יש לך', 'מבצע?'),
          p("פרסם אותו בכמה לחיצות דרך <strong>'פרסם מבצע'</strong> באיזור האישי — והעסק עולה לראש עמוד הבית."),
          notice('6 העסקים עם המבצעים המעודכנים ביותר מופיעים בראש עמוד הבית. לקוחות אוהבים מבצעים — ככל שתעדכן, כך תעלה גבוה יותר ותקבל חשיפה גבוהה.', 'המבצעים הכי מעודכנים — בראש העמוד'),
          notice('כל מבצע נשלח אוטומטית בניוזלטר לכל רשימת התפוצה. מבצע אחד = חשיפה בשני מקומות חמים.', 'וגם בניוזלטר המבצעים', 'blue'),
          p('<strong>יותר חשיפה = יותר לקוחות</strong>', { center: true }),
          button(`${origin}/my-business/${encodeURIComponent(business.id)}/promo`, 'פרסום מבצע באיזור האישי'),
          signature('בהצלחה,<br>צוות מ׳חדש'),
          notice('יש לכם שאלה או משהו לא ברור? פשוט השיבו למייל זה ונשמח לעמוד לרשותכם ולענות על כל דבר.', undefined, 'blue'),
        ].join(''),
      });

      const emailData = {
        from: `צוות מ׳חדש <info@pirsum-hamonim.com>`,
        to: [ownerEmail],
        subject: subject,
        html: saleHtml,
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
          description: 'sale_followup',
          html_body: saleHtml,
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

      // השהיה קצרה בין מיילים לכיבוד מגבלות Resend
      await new Promise(resolve => setTimeout(resolve, 250));
    }

    return Response.json({ success: true, sent: sentCount, skipped: skippedCount, results });
  } catch (error) {
    console.error('sendSaleFollowup error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});