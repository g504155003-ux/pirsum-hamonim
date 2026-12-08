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
      const followupHtml = emailShell({
        title: 'גלה את עורך דפי הנחיתה',
        preheader: `כלי חדש שכדאי להכיר לעסק "${business.name}"`,
        unsubscribeUrl: `${origin}/unsubscribe?email=${encodeURIComponent(ownerEmail)}`,
        body: [
          h1('גלה את', 'עורך דפי הנחיתה'),
          p('שלום,'),
          p(`לפני יומיים אישרנו את העסק <strong>"${business.name}"</strong> לפרסום באתר. רצינו להכיר לך כלי חדש שכדאי לך להכיר:`),
          notice('כעת תוכל לערוך את דף העסק כ<strong>דף נחיתה מעוצב</strong> — עם <strong>תבניות מוכנות</strong> או מהתחלה. אפשר גם להשתמש בו כ<strong>דף נחיתה עצמאי</strong>, ללא קשר לאתר.', 'עריכת דף נחיתה לעסק שלך'),
          button(`${origin}/my-business/${encodeURIComponent(business.id)}/landing-pages`, 'כנס לעריכת דף הנחיתה'),
          signature('בהצלחה,<br>צוות מ׳חדש'),
        ].join(''),
      });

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