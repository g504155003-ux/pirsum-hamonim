import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const ADMIN_EMAIL = 'g504155003@gmail.com';

async function sendEmail(to, subject, html, cc) {
    if (!RESEND_API_KEY) return;
    const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${RESEND_API_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            from: 'מ׳חדש <info@pirsum-hamonim.com>',
            to: [to],
            subject,
            html,
            ...(Array.isArray(cc) && cc.length > 0 ? { cc } : {})
        })
    });
    console.log(`[tranzilaNotify] email to ${to}: ${res.status}`);
}

Deno.serve(async (req) => {
    if (req.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405 });
    }

    let notify = {};

    try {
        const url = new URL(req.url);
        // נסה קודם מ-URL, אחר כך מ-cfields (טרנזילה לפעמים מוחק query params)
        let businessIdFromUrl = url.searchParams.get('business_id');
        let monthsFromUrl = parseInt(url.searchParams.get('months') || '0');
        let ownerEmailFromUrl = url.searchParams.get('owner_email') || '';

        const contentType = req.headers.get('content-type') || '';
        if (contentType.includes('application/x-www-form-urlencoded')) {
            const text = await req.text();
            const params = new URLSearchParams(text);
            for (const [key, value] of params.entries()) notify[key] = value;
        } else if (contentType.includes('multipart/form-data')) {
            const formData = await req.formData();
            for (const [key, value] of formData.entries()) notify[key] = value;
        } else {
            const text = await req.text();
            try { notify = JSON.parse(text); } catch { notify = Object.fromEntries(new URLSearchParams(text)); }
        }

        // אם לא הגיע מ-URL — קרא מ-cfields שטרנזילה שולח ב-body
        if (!businessIdFromUrl) businessIdFromUrl = notify['cfield1'] || null;
        if (!monthsFromUrl) monthsFromUrl = parseInt(notify['cfield2'] || '1');
        if (!ownerEmailFromUrl) ownerEmailFromUrl = notify['cfield3'] || '';

        console.log('[tranzilaNotify] received, business_id:', businessIdFromUrl, 'months:', monthsFromUrl, 'owner:', ownerEmailFromUrl);
        console.log('[tranzilaNotify] payload:', JSON.stringify(notify));

        const responseCode = notify['Response'];
        const isSuccess = responseCode === '000' || responseCode === '0' || responseCode === 0;
        const amount = parseFloat(notify['sum'] || notify['amount'] || 0);
        const tranzilaToken = notify['TranzilaTK'] || notify['tranzilaTK'] || null;
        const confirmationCode = notify['ConfirmationCode'] || notify['confirmationcode'] || null;
        const last4 = notify['ccno'] || notify['cardnum'] || notify['last4'] || null;

        if (!businessIdFromUrl) {
            console.warn('[tranzilaNotify] no business_id in URL, cannot process');
            return new Response('OK', { status: 200 });
        }

        const base44 = createClientFromRequest(req);

        // שלוף עסק לפי ID ישירות
        const business = await base44.asServiceRole.entities.Business.get(businessIdFromUrl);

        if (!business) {
            console.warn('[tranzilaNotify] business not found:', businessIdFromUrl);
            return new Response('OK', { status: 200 });
        }

        const paymentMonths = monthsFromUrl || business.payment_months || 1;
        const ownerEmail = ownerEmailFromUrl || business.owner_email || business.created_by || '';
        const businessName = business.name || '';

        // חישוב תאריך סיום פרסום חדש — מאריך מהתאריך הנוכחי או מהיום (המאוחר מביניהם)
        let newPublishingEndDate = null;
        if (isSuccess) {
            const now = new Date();
            const baseDate = business.publishing_end_date && new Date(business.publishing_end_date) > now
                ? new Date(business.publishing_end_date)
                : now;
            newPublishingEndDate = new Date(baseDate);
            newPublishingEndDate.setMonth(newPublishingEndDate.getMonth() + paymentMonths);
        }

        // עדכון העסק
        await base44.asServiceRole.entities.Business.update(business.id, {
            payment_status: isSuccess ? 'paid' : 'failed',
            payment_plan: isSuccess ? 'premium' : business.payment_plan,
            payment_months: paymentMonths,
            payment_amount: amount,
            payment_date: isSuccess ? new Date().toISOString() : business.payment_date,
            tranzila_confirmation_code: confirmationCode,
            tranzila_token: tranzilaToken,
            ...(newPublishingEndDate ? { publishing_end_date: newPublishingEndDate.toISOString() } : {}),
            is_active: false, // ממתין לאישור מנהל
        });

        console.log(`[tranzilaNotify] updated business "${businessName}" (${business.id}) → ${isSuccess ? 'paid' : 'failed'}, ${paymentMonths} months, ${amount}₪`);

        if (isSuccess) {
            const expiryDate = new Date();
            expiryDate.setMonth(expiryDate.getMonth() + paymentMonths);
            const expiryStr = expiryDate.toLocaleDateString('he-IL', { year: 'numeric', month: 'long', day: 'numeric' });
            const paymentDateStr = new Date().toLocaleDateString('he-IL', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
            const dashboardUrl = 'https://pirsum-hamonim.com/Dashboard';

            // ─── מייל לבעל העסק ───
            const ownerHtml = `
<div dir="rtl" style="font-family: 'Heebo', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08);">
  <div style="background: #fbc403; padding: 36px 24px; text-align: center;">
    <div style="font-size:30px;font-weight:900;color:#11457a;letter-spacing:0.5px;font-family:'Assistant','Heebo',Arial,sans-serif;">מ׳חדש<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#4fbf26;margin-right:3px;vertical-align:top;"></span></div>
    <div style="color: #11457a; font-size: 14px; margin-top: 6px;">פלטפורמת פרסום וגילוי עסקים לציבור החרדי</div>
  </div>
  <div style="padding: 32px 28px; text-align: right; direction: rtl; color: #1e293b; font-size: 15px; line-height: 1.7;">
    <h2 style="color: #11457a; margin-top: 0; font-size: 22px;">✅ התשלום התקבל בהצלחה!</h2>
    <p>שלום,<br>תשלומך עבור פרסום העסק <strong>${businessName}</strong> התקבל ואושר.</p>
    <div style="background: #f5f3ff; border: 2px solid #11457a; border-radius: 12px; padding: 20px; margin: 20px 0;">
      <h3 style="color: #5b21b6; margin-top: 0; font-size: 16px;">📋 פרטי העסקה</h3>
      <table style="width: 100%; font-size: 14px; line-height: 2.2; border-collapse: collapse;">
        <tr><td style="color: #64748b; width: 45%;">שם העסק:</td><td><strong>${businessName}</strong></td></tr>
        <tr><td style="color: #64748b;">מסלול:</td><td><strong>פרמיום — ${paymentMonths} ${paymentMonths === 1 ? 'חודש' : 'חודשים'}</strong></td></tr>
        <tr><td style="color: #64748b;">סכום ששולם:</td><td><strong style="color: #11457a; font-size: 18px;">${amount} ₪</strong></td></tr>
        <tr><td style="color: #64748b;">תאריך תשלום:</td><td><strong>${paymentDateStr}</strong></td></tr>
        ${confirmationCode ? `<tr><td style="color: #64748b;">מספר אישור:</td><td><strong>${confirmationCode}</strong></td></tr>` : ''}
        ${last4 ? `<tr><td style="color: #64748b;">כרטיס אשראי:</td><td><strong>****${last4}</strong></td></tr>` : ''}
        <tr><td style="color: #64748b;">תוקף הפרסום:</td><td><strong>עד ${expiryStr}</strong></td></tr>
      </table>
    </div>
    <div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 16px; margin: 20px 0;">
      <p style="color: #92400e; margin: 0; font-size: 14px;"><strong>⏳ הצעד הבא:</strong> העסק שלך ממתין לאישור צוות מ׳חדש. לאחר האישור (בד"כ תוך מספר שעות), העסק יופיע באתר אוטומטית.</p>
    </div>
    <div style="text-align: center; margin: 28px 0;">
      <a href="${dashboardUrl}" style="background: #11457a; color: white; padding: 14px 32px; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 15px; display: inline-block;">כנס ללוח הבקרה שלך ›</a>
    </div>
  </div>
  <div style="background: #f8fafc; padding: 16px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0;">
    © ${new Date().getFullYear()} מ׳חדש | <a href="https://pirsum-hamonim.com/unsubscribe?email=${encodeURIComponent(ownerEmail)}" style="color: #11457a;">הסרה מרשימת התפוצה</a>
  </div>
</div>`;

            // ─── מייל למנהל ───
            const adminHtml = `
<div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 2px solid #11457a;">
  <div style="background: #11457a; padding: 20px 24px; color: white;">
    <h2 style="margin: 0; font-size: 20px;">💳 תשלום חדש — עסק ממתין לאישורך</h2>
  </div>
  <div style="padding: 24px; direction: rtl; text-align: right; color: #1e293b; font-size: 14px; line-height: 2;">
    <table style="width: 100%; border-collapse: collapse;">
      <tr style="background: #f5f3ff;"><td style="padding: 8px 12px; color: #64748b; width: 40%;">שם העסק:</td><td style="padding: 8px 12px;"><strong>${businessName}</strong></td></tr>
      <tr><td style="padding: 8px 12px; color: #64748b;">מזהה עסק:</td><td style="padding: 8px 12px;"><code>${business.id}</code></td></tr>
      <tr style="background: #f5f3ff;"><td style="padding: 8px 12px; color: #64748b;">בעל עסק:</td><td style="padding: 8px 12px;">${ownerEmail}</td></tr>
      <tr><td style="padding: 8px 12px; color: #64748b;">מסלול:</td><td style="padding: 8px 12px;"><strong>פרמיום — ${paymentMonths} ${paymentMonths === 1 ? 'חודש' : 'חודשים'}</strong></td></tr>
      <tr style="background: #f5f3ff;"><td style="padding: 8px 12px; color: #64748b;">סכום:</td><td style="padding: 8px 12px;"><strong style="color: #11457a; font-size: 18px;">${amount} ₪</strong></td></tr>
      <tr><td style="padding: 8px 12px; color: #64748b;">תאריך תשלום:</td><td style="padding: 8px 12px;">${paymentDateStr}</td></tr>
      ${confirmationCode ? `<tr style="background: #f5f3ff;"><td style="padding: 8px 12px; color: #64748b;">קוד אישור:</td><td style="padding: 8px 12px;"><strong>${confirmationCode}</strong></td></tr>` : ''}
      ${last4 ? `<tr><td style="padding: 8px 12px; color: #64748b;">כרטיס:</td><td style="padding: 8px 12px;">****${last4}</td></tr>` : ''}
      <tr style="background: #f5f3ff;"><td style="padding: 8px 12px; color: #64748b;">תוקף פרסום:</td><td style="padding: 8px 12px;">עד ${expiryStr}</td></tr>
    </table>
    <div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 8px; padding: 14px; margin-top: 20px; text-align: center;">
      <strong style="color: #92400e;">⚠️ העסק ממתין לאישורך לפרסום!</strong>
    </div>
    <div style="text-align: center; margin-top: 20px;">
      <a href="https://pirsum-hamonim.com/Admin" style="background: #11457a; color: white; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 14px; display: inline-block;">עבור ללוח הניהול לאישור ›</a>
    </div>
  </div>
</div>`;

            await Promise.all([
                ownerEmail ? sendEmail(ownerEmail, `✅ התשלום התקבל! העסק "${businessName}" ממתין לאישור`, ownerHtml) : Promise.resolve(),
                sendEmail(ADMIN_EMAIL, `💳 תשלום חדש — ${businessName} ממתין לאישורך`, adminHtml, ['chevijega@gmail.com'])
            ]);

            console.log(`[tranzilaNotify] emails sent for business ${business.id} to ${ownerEmail} + admin`);
        }

        return new Response('OK', { status: 200 });

    } catch (error) {
        console.error('[tranzilaNotify] error:', error.message);
        return new Response('OK', { status: 200 });
    }
});