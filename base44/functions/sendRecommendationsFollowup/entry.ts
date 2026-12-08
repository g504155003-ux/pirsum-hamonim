import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { isSendRestrictedToday } from '../../shared/sendRestrictions.ts';
import { emailShell, h1, p, notice, button, signature } from '../../shared/mchadashEmail.ts';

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
    const allFollowups = await base44.asServiceRole.entities.AdminEmail.filter({ description: 'landing_page_followup' });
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
    const allRecFollowups = await base44.asServiceRole.entities.AdminEmail.filter({ description: 'recommendations_followup' });
    const recFollowedUpBusinessIds = new Set(allRecFollowups.map(e => e.business_id).filter(Boolean));

    // שלוף רשימת הסרה מראש
    const unsubscribed = await base44.asServiceRole.entities.UnsubscribeList.list();
    const unsubscribedEmails = new Set(unsubscribed.map(u => u.email?.toLowerCase()).filter(Boolean));

    const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
    if (!RESEND_API_KEY) {
      return Response.json({ error: 'RESEND_API_KEY not configured' }, { status: 500 });
    }

    const origin = 'https://pirsum-hamonim.com';
    let sentCount = 0;
    let skippedCount = 0;
    const results = [];

    // סינון מוקדם: רק עסקים שטרם קיבלו מייל המלצות ושקיבלו מייל המשך לפני 3-10 ימים (מכסה גם דחיית שישי/שבת)
    const candidates = [];
    for (const [businessId, followupSentDate] of followupByBusiness.entries()) {
      if (recFollowedUpBusinessIds.has(businessId)) {
        skippedCount++;
        continue;
      }
      const daysSinceFollowup = Math.floor((todayDate - new Date(followupSentDate.toDateString())) / (1000 * 60 * 60 * 24));
      if (daysSinceFollowup < 3 || daysSinceFollowup > 10) continue;
      candidates.push(businessId);
    }

    // שליפת כל העסקים הרלוונטיים בקריאות מקובצות (במקום קריאה לכל עסק) — מניעת חריגה ממכסת הקריאות
    const businessById = new Map();
    for (let i = 0; i < candidates.length; i += 100) {
      const chunk = candidates.slice(i, i + 100);
      const found = await base44.asServiceRole.entities.Business.filter({ id: { $in: chunk } });
      for (const b of (found.items || found)) businessById.set(b.id, b);
    }

    for (const businessId of candidates) {
      const business = businessById.get(businessId);
      if (!business) continue;

      const ownerEmail = business.owner_email;
      if (!ownerEmail) continue;

      // דלג אם ברשימת הסרה
      if (unsubscribedEmails.has(ownerEmail.toLowerCase())) continue;

      // כיבוי התראות — אם בעל העסק כיבה מיילי המלצות או את המתג הראשי, דלג
      if (business.notif_master_enabled === false || business.notif_recommendation_pending === false) continue;

      const recHtml = emailShell({
        title: 'רק 6 עסקים מופיעים ב"המומלצים ביותר"',
        preheader: 'המקום הראשון שכל לקוח רואה בעמוד הבית',
        unsubscribeUrl: `${origin}/unsubscribe?email=${encodeURIComponent(ownerEmail)}`,
        body: [
          h1('רק 6 עסקים מופיעים ב', '"המומלצים ביותר"'),
          p('שלום,'),
          p('בעמוד הבית, תחת הכותרת <strong>"המומלצים ביותר"</strong>, מופיעים רק <strong>ששת העסקים עם הכי הרבה המלצות</strong> — זה המקום הראשון שכל לקוח רואה.'),
          notice('לקוח חדש בוחר עסק לפי ההמלצות של לקוחות מרוצים. ככל שתאסוף יותר המלצות — כך תעלה לטופ 6 ותגיע לעיני יותר לקוחות. בקש מכל לקוח מרוצה המלצה קצרה, והיא תתפרסם בדף העסק שלך לעיני כל הגולשים.', 'לקוחות מחפשים עסקים עם המלצות'),
          button(`${origin}/my-business/${encodeURIComponent(business.id)}/send`, 'בקשת המלצה מלקוחות'),
          signature('בהצלחה,<br>צוות מ׳חדש'),
        ].join(''),
      });

      const emailData = {
        from: `צוות מ׳חדש <info@pirsum-hamonim.com>`,
        to: [ownerEmail],
        subject: `⭐ רק 6 עסקים ב"המומלצים ביותר" — העסק שלך בפנים?`,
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
          subject: `⭐ רק 6 עסקים ב"המומלצים ביותר" — העסק שלך בפנים?`,
          email_type: 'message',
          description: 'recommendations_followup',
          html_body: recHtml,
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
    console.error('sendRecommendationsFollowup error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});