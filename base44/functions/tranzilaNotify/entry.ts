import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
    // טרנזילה שולחת POST בלבד
    if (req.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405 });
    }

    let notify = {};

    try {
        const contentType = req.headers.get('content-type') || '';

        if (contentType.includes('application/x-www-form-urlencoded')) {
            const text = await req.text();
            const params = new URLSearchParams(text);
            for (const [key, value] of params.entries()) {
                notify[key] = value;
            }
        } else if (contentType.includes('multipart/form-data')) {
            const formData = await req.formData();
            for (const [key, value] of formData.entries()) {
                notify[key] = value;
            }
        } else {
            // נסיון לפרסר כ-JSON או טקסט
            const text = await req.text();
            try { notify = JSON.parse(text); } catch { notify = Object.fromEntries(new URLSearchParams(text)); }
        }

        console.log('[tranzilaNotify] received:', JSON.stringify(notify));

        const responseCode = notify['Response'];
        const isSuccess = responseCode === '000' || responseCode === '0' || responseCode === 0;
        const amount = parseFloat(notify['sum'] || notify['amount'] || 0);
        const tranzilaToken = notify['TranzilaTK'] || notify['tranzilaTK'] || null;
        const confirmationCode = notify['ConfirmationCode'] || notify['confirmationcode'] || null;

        if (amount > 0) {
            const base44 = createClientFromRequest(req);

            // חיפוש עסק עם payment_status=pending שהסכום תואם + נוצר לאחרונה (30 דקות)
            const since = new Date(Date.now() - 30 * 60 * 1000).toISOString();
            const businesses = await base44.asServiceRole.entities.Business.filter({
                payment_status: 'pending',
                payment_amount: Math.round(amount)
            }, '-created_date', 5);

            // סנן לפי תאריך
            const recentBusiness = businesses.find(b => {
                const created = new Date(b.created_date || b.updated_date);
                return created > new Date(since);
            }) || businesses[0]; // fallback לאחרון אם אין תוך 30 דק

            if (recentBusiness) {
                await base44.asServiceRole.entities.Business.update(recentBusiness.id, {
                    payment_status: isSuccess ? 'paid' : 'failed',
                    tranzila_confirmation_code: confirmationCode,
                    tranzila_token: tranzilaToken,
                });
                console.log(`[tranzilaNotify] updated business ${recentBusiness.id} → ${isSuccess ? 'paid' : 'failed'}`);
            } else {
                console.warn('[tranzilaNotify] no matching business found for amount:', amount);
            }
        }

        // חובה להחזיר "OK" כדי שטרנזילה לא תשלח שוב
        return new Response('OK', { status: 200 });

    } catch (error) {
        console.error('[tranzilaNotify] error:', error.message);
        // גם בשגיאה — מחזירים 200 כדי למנוע retry אגרסיבי של טרנזילה
        return new Response('OK', { status: 200 });
    }
});