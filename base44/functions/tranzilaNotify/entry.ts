import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';
import { emailShell, h1, p, infoBox, notice, button } from '../../shared/mchadashEmail.ts';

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
            const ownerHtml = emailShell({
                title: 'התשלום התקבל בהצלחה',
                preheader: `תשלומך עבור פרסום העסק ${businessName} התקבל ואושר`,
                unsubscribeUrl: `https://pirsum-hamonim.com/unsubscribe?email=${encodeURIComponent(ownerEmail)}`,
                body: [
                    h1('התשלום התקבל בהצלחה!'),
                    p(`שלום,<br>תשלומך עבור פרסום העסק <strong>${businessName}</strong> התקבל ואושר.`),
                    infoBox([
                        ['שם העסק:', businessName],
                        ['מסלול:', `פרמיום — ${paymentMonths} ${paymentMonths === 1 ? 'חודש' : 'חודשים'}`],
                        ['סכום ששולם:', `${amount} ₪`],
                        ['תאריך תשלום:', paymentDateStr],
                        ...(confirmationCode ? [['מספר אישור:', `${confirmationCode}`] as [string, string]] : []),
                        ...(last4 ? [['כרטיס אשראי:', `****${last4}`] as [string, string]] : []),
                        ['תוקף הפרסום:', `עד ${expiryStr}`],
                    ], 'פרטי העסקה'),
                    notice('העסק שלך ממתין לאישור צוות מ׳חדש. לאחר האישור (בד"כ תוך מספר שעות), העסק יופיע באתר אוטומטית.', 'הצעד הבא:', 'yellow'),
                    button(dashboardUrl, 'כנס ללוח הבקרה שלך ›'),
                ].join(''),
            });

            // ─── מייל למנהל ───
            const adminHtml = emailShell({
                title: 'תשלום חדש — עסק ממתין לאישורך',
                hideAutomatedMessage: true,
                body: [
                    h1('תשלום חדש — עסק ממתין לאישורך'),
                    infoBox([
                        ['שם העסק:', businessName],
                        ['מזהה עסק:', `<code>${business.id}</code>`],
                        ['בעל עסק:', ownerEmail],
                        ['מסלול:', `פרמיום — ${paymentMonths} ${paymentMonths === 1 ? 'חודש' : 'חודשים'}`],
                        ['סכום:', `${amount} ₪`],
                        ['תאריך תשלום:', paymentDateStr],
                        ...(confirmationCode ? [['קוד אישור:', `${confirmationCode}`] as [string, string]] : []),
                        ...(last4 ? [['כרטיס:', `****${last4}`] as [string, string]] : []),
                        ['תוקף פרסום:', `עד ${expiryStr}`],
                    ]),
                    notice('<strong>העסק ממתין לאישורך לפרסום!</strong>', undefined, 'yellow'),
                    button('https://pirsum-hamonim.com/Admin', 'עבור ללוח הניהול לאישור ›'),
                ].join(''),
            });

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