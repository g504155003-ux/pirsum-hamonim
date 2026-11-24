import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { isSendRestrictedToday } from '../../shared/sendRestrictions.ts';
import { createNotifPrefsToken } from '../../shared/notifPrefsToken.ts';
import { emailShell, h1, h2, p, notice, card, button, signature } from '../../shared/mchadashEmail.ts';

// תמונת הפתיחה של סרטון ההדרכה המוצגת במייל
const GUIDE_VIDEO_POSTER_URL = 'https://media.base44.com/images/public/68bc9c6dd094981d49282e0d/f73415a93_Screenshot2026-09-15021042.png';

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

    // שלוף את כל המיילים שנשלחו כמייל המלצות (בפועל — עם html_body)
    const allRecFollowups = await base44.asServiceRole.entities.AdminEmail.filter({
      description: 'recommendations_followup'
    });
    const sentRecFollowups = allRecFollowups.filter(e => e.html_body || e.resend_email_id);
    // מפה: business_id → תאריך שליחת מייל ההמלצות
    const recFollowupByBusiness = new Map();
    for (const e of sentRecFollowups) {
      if (!e.business_id) continue;
      const sentDate = new Date(e.sent_at);
      if (isNaN(sentDate.getTime())) continue;
      if (!recFollowupByBusiness.has(e.business_id) || sentDate < recFollowupByBusiness.get(e.business_id)) {
        recFollowupByBusiness.set(e.business_id, sentDate);
      }
    }

    // שלוף את כל המיילים שכבר נשלחו כמייל קידום עסקים
    const allPromoFollowups = await base44.asServiceRole.entities.AdminEmail.filter({
      description: 'promotion_followup'
    });
    const promoFollowedUpBusinessIds = new Set(allPromoFollowups.map(e => e.business_id).filter(Boolean));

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

    // אסוף מזהי עסקים מועמדים (טווח תאריכים + טרם קיבלו מייל קידום המשך)
    const candidateIds = [];
    for (const [businessId, recSentDate] of recFollowupByBusiness.entries()) {
      if (promoFollowedUpBusinessIds.has(businessId)) {
        skippedCount++;
        continue;
      }
      const daysSinceRec = Math.floor((todayDate - new Date(recSentDate.toDateString())) / (1000 * 60 * 60 * 24));
      if (daysSinceRec < 3 || daysSinceRec > 10) continue;
      candidateIds.push(businessId);
    }

    // שלוף את כל העסקים המועמדים בקריאה אחת במקום קריאה לכל עסק — מונע חריגת rate limit
    const candidatePage = candidateIds.length
      ? await base44.asServiceRole.entities.Business.filter(
          { id: { $in: candidateIds } },
          { fields: ['name', 'owner_email', 'notif_master_enabled', 'notif_promotion_reminders'], limit: 500 }
        )
      : { items: [] };
    const candidateBusinesses = candidatePage.items || candidatePage;
    const businessById = new Map(candidateBusinesses.map(b => [b.id, b]));

    for (const businessId of candidateIds) {
      const business = businessById.get(businessId);
      if (!business) continue;

      const ownerEmail = business.owner_email;
      if (!ownerEmail) continue;

      // דלג אם ברשימת הסרה
      if (unsubscribedEmails.has(ownerEmail.toLowerCase())) continue;

      // טוקן חתום לקישור ההסרה — מאפשר לבעל העסק לנהל העדפות מהקישור ללא התחברות
      const unsubToken = await createNotifPrefsToken(ownerEmail);

      // כיבוי התראות — אם בעל העסק כיבה תזכורות קידום או את המתג הראשי, דלג
      if (business.notif_master_enabled === false || business.notif_promotion_reminders === false) continue;

      const promoHtml = emailShell({
        title: 'כל שליחה מקדמת את העסק שלך',
        preheader: `עוד דרך פשוטה וחינמית להגדיל את החשיפה של "${business.name}"`,
        unsubscribeUrl: `${origin}/unsubscribe?email=${encodeURIComponent(ownerEmail)}&t=${encodeURIComponent(unsubToken)}`,
        body: [
          h1('כל שליחה מקדמת', 'את העסק שלך'),
          p('שלום,'),
          p(`רצינו להכיר לך עוד דרך פשוטה וחינמית להגדיל את החשיפה של העסק <strong>"${business.name}"</strong> ולהגיע ללקוחות חדשים:`),
          notice('מתוך האתר תוכל לשלוח <strong>מיילים מעוצבים ופרסומיים</strong> ללקוחות שלך, או לבקש מהם <strong>המלצה על העסק</strong>. אפשר גם לקבל <strong>קישור לשליחה דרך הוואטסאפ</strong>, כדי לשתף את העסק שלך בקלות עם כמה שיותר אנשים.', 'שליחת מיילים פרסומיים ובקשת המלצות — ישירות מהאתר', 'blue'),
          notice('כל שליחת מייל או לחיצה של משתמש חדש על הקישור שלך, <strong>מקדמת את העסק למקום גבוה יותר</strong> בעמוד הבית ובעמוד הקטגוריה שלך. ככל שתהיה פעיל יותר בשליחות — כך העסק שלך יקבל <strong>יותר חשיפה ללקוחות פוטנציאליים</strong> שמחפשים בדיוק את השירות שלך.', 'כל שליחה וכל לחיצה — מקדמת את העסק שלך'),
          h2('צפו בסרטון ההדרכה הקצר'),
          card('לחיצה על התמונה תפתח את עמוד ההדרכות באתר', { image: GUIDE_VIDEO_POSTER_URL, href: `${origin}/VideoGuide` }),
          button(`${origin}/Dashboard`, 'כניסה ללוח הבקרה'),
          signature('בהצלחה,<br>צוות מ׳חדש'),
          notice('יש לכם שאלה או משהו לא ברור? פשוט השיבו למייל זה ונשמח לעמוד לרשותכם ולענות על כל דבר.', undefined, 'blue'),
        ].join(''),
      });

      const emailData = {
        from: `צוות מ׳חדש <info@pirsum-hamonim.com>`,
        to: [ownerEmail],
        subject: `🚀 כל שליחה מקדמת את העסק "${business.name}" למקום גבוה יותר`,
        html: promoHtml,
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
          subject: `🚀 כל שליחה מקדמת את העסק "${business.name}" למקום גבוה יותר`,
          email_type: 'message',
          description: 'promotion_followup',
          html_body: promoHtml,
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

      // השהייה קצרה בין מיילים לכיבוד מגבלות Resend
      await new Promise(resolve => setTimeout(resolve, 250));
    }

    return Response.json({ success: true, sent: sentCount, skipped: skippedCount, results });
  } catch (error) {
    console.error('sendPromotionFollowup error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});