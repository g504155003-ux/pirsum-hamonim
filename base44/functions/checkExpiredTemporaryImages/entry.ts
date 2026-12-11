import { createClient, createClientFromRequest } from 'npm:@base44/sdk@0.8.23';
import { isAdminOrService } from '../../shared/authGuards.ts';
import { createPromoExtendLinks } from '../../shared/promoExtendToken.ts';
import { escapeHtml } from '../../shared/escapeHtml.ts';
import { h1, p, list, steps, notice, button, signature } from '../../shared/mchadashEmail.ts';

// בלוק הסבר על התועלת של פרסום מבצע — משותף לשני המיילים
const promoBenefitsBlock = notice(
    list([
        'העסק שלך מוצג לגולשים שמסננים לפי הכפתור <strong>"עכשיו במבצע"</strong> — קהל שמחפש דווקא מבצעים',
        'המבצע מופץ למנויי <strong>הניוזלטר של העסקים במבצע</strong> — חשיפה נוספת לקהל חדש',
        'כרטיס העסק שלך בולט עם תג "מבצע" שמושך לחיצות ופניות',
    ]),
    'למה כדאי לפרסם מבצע?',
    'yellow'
);

const dashboardCta = (business) => button(
    `https://pirsum-hamonim.com/my-business/${encodeURIComponent(business.id)}/promo`,
    'כניסה לעמוד פרסום המבצע'
);

// כותרת הוראה + שלושה כפתורי הארכה (7/14/30 ימים) — לחיצה מאריכה את המבצע בלי התחברות
const extendBlock = (links, title, intro) => `
    <div style="background-color: #f0fdfa; border-right: 4px solid #14b8a6; border-radius: 12px; padding: 18px; margin: 24px 0; text-align: center;">
        <p style="margin: 0 0 6px; font-weight: 800; font-size: 18px; color: #0f766e;">${title}</p>
        <p style="margin: 0 0 14px; color: #334155;">${intro}</p>
        ${[7, 14, 30].map((d) => `<a href="${links[d]}" style="display: inline-block; background-color: #0d9488; color: white; padding: 12px 22px; margin: 4px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 16px;">עוד ${d} ימים</a>`).join('')}
    </div>
`;


// התראה ראשונה — נשלחת פעם אחת בערך 24 שעות לפני פקיעת המבצע
function preExpiryEmail(business, links) {
    const name = escapeHtml(business.name);
    return [
        h1('⏳ המבצע שפרסמת מסתיים בעוד פחות מיממה'),
        p('שלום,'),
        p(`המבצע שפרסמת בעסק <strong>"${name}"</strong> עומד להסתיים — בעוד פחות מ-24 שעות תוקף הפרסום יפוג, והוא יוסר מהאתר.`),
        promoBenefitsBlock,
        extendBlock(links, 'כן, אני רוצה להאריך את המבצע שפרסמתי', 'לחץ על אחד הכפתורים ונאריך בשבילך את המבצע שפרסמת. התמונה נשמרה, אין צורך להעלות אותה מחדש.'),
        dashboardCta(business),
        signature('בהצלחה,<br>צוות מ׳חדש'),
    ].join('');
}

// התראה שנייה — נשלחת פעם אחת לאחר שהמבצע הוסר
function expiredEmail(business, links) {
    const name = escapeHtml(business.name);
    return [
        h1('הפרסום של המבצע שפרסמת הוסר מהאתר'),
        p('שלום,'),
        p(`תוקף המבצע שפרסמת בעסק <strong>"${name}"</strong> פג, והפרסום הוסר מהאתר.`),
        extendBlock(links, 'כן, אני רוצה להחזיר את המבצע שפרסמתי', 'לחץ על אחד הכפתורים ונחזיר בשבילך לאתר את המבצע שפרסמת. התמונה נשמרה אצלנו.'),
        promoBenefitsBlock,
        notice(
            steps([
                'כנס ל<strong>"האיזור האישי"</strong> (לוח הבקרה)',
                'לחץ על הכפתור <strong>"פרסם מבצע/הנחה מיוחדת"</strong>',
                'התמונה נשמרה אצלך — פשוט הארך את התוקף, או העלה מבצע חדש',
            ]),
            'הכל לא אבוד — את המבצע ניתן להחזיר בכמה לחיצות:',
            'green'
        ),
        dashboardCta(business),
        signature('בהצלחה,<br>צוות מ׳חדש'),
    ].join('');
}

Deno.serve(async (req) => {
    try {
        // מייל דוגמה: שני המיילים לעסק מסוים, לכתובת אחת בלבד (מנהל/מערכת בלבד)
        const reqBody = await req.clone().json().catch(() => ({}));
        if (reqBody?.sample_to) {
            const sb = createClientFromRequest(req);
            if (!(await isAdminOrService(sb))) return Response.json({ error: 'Unauthorized' }, { status: 403 });
            const found = await sb.asServiceRole.entities.Business.filter({ id: String(reqBody.business_id || '') });
            const biz = found[0] || { id: 'SAMPLE_BUSINESS_ID', name: 'העסק לדוגמה' };
            const links = await createPromoExtendLinks(biz.id);
            const out = [];
            for (const [i, mail] of [
                ['[דוגמה 1/2] ⏳ המבצע שפרסמת בעסק "' + biz.name + '" מסתיים מחר — כך מאריכים אותו', preExpiryEmail(biz, links)],
                ['[דוגמה 2/2] הפרסום של המבצע שפרסמת בעסק "' + biz.name + '" הוסר — כך מחזירים אותו', expiredEmail(biz, links)]
            ].entries()) {
                const r = await sb.asServiceRole.functions.invoke('sendEmailViaResend', {
                    to: String(reqBody.sample_to), subject: mail[0], html: mail[1], from_name: 'פרסום המונים - התראת מבצע'
                });
                out.push({ n: i + 1, ok: r?.data?.success ?? null });
            }
            return Response.json({ success: true, sample: true, out });
        }

        // Build client manually — avoids createClientFromRequest parsing the truncated
        // host header sent by EventBridge automations ("-49282e0d.base44.app")
        const appId = Deno.env.get('BASE44_APP_ID');
        const serviceAuthHeader = req.headers.get('base44-service-authorization') || '';
        const serviceToken = serviceAuthHeader.replace('Bearer ', '').trim();
        const base44 = createClient({
            appId,
            apiUrl: 'https://app.base44.com',
            ...(serviceToken ? { serviceToken } : {}),
        });

        const now = new Date();
        const DAY_MS = 24 * 60 * 60 * 1000;

        const listRes = await base44.asServiceRole.entities.Business.list('-created_date', 1000);
        const allBusinesses = Array.isArray(listRes) ? listRes : (listRes.items || listRes.data || []);
        const withPromo = allBusinesses.filter(b => b.temporary_image_url && b.owner_email);

        let preExpirySent = 0;
        let expiredSent = 0;
        let deferred = 0;
        let expiredCleared = 0;

        for (const business of withPromo) {
            const expiry = business.temporary_image_expiry_date ? new Date(business.temporary_image_expiry_date) : null;
            if (!expiry || isNaN(expiry.getTime())) continue;

            // מיילי ניהול עסק כבויים — לא נשלחות התראות (הניקוי ממשיך כרגיל)
            const notifEnabled = business.notif_master_enabled !== false && business.notif_business_management !== false;

            const msRemaining = expiry.getTime() - now.getTime();

            // התראה מראש — נותרו עד 24 שעות למבצע (חלון יומי; נשלחת פעם אחת לכל מחזור מבצע)
            if (notifEnabled && msRemaining > 0 && msRemaining <= DAY_MS) {
                const preNotified = business.temporary_image_pre_expiry_notified_at
                    ? new Date(business.temporary_image_pre_expiry_notified_at)
                    : null;
                const alreadyNotifiedThisCycle = preNotified && preNotified >= expiry;

                if (!alreadyNotifiedThisCycle) {
                    const res = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                        to: business.owner_email,
<<<<<<< HEAD
                        subject: `⏳ המבצע של "${business.name}" מסתיים מחר — כך מאריכים אותו`,
                        html: preExpiryEmail(business),
                        from_name: 'מ׳חדש - התראת מבצע',
=======
                        subject: `⏳ המבצע שפרסמת בעסק "${business.name}" מסתיים מחר — כך מאריכים אותו`,
                        html: preExpiryEmail(business, await createPromoExtendLinks(business.id)),
                        from_name: 'פרסום המונים - התראת מבצע',
>>>>>>> 0ba6f674259807fc4bb76065602bb503e056bcd6
                        reply_to: 'info@pirsum-hamonim.com',
                        business_id: business.id,
                        business_name: business.name,
                        email_type: 'promo_expiry_warning',
                        defer_if_restricted: true
                    });

                    if (res?.data?.success) {
                        await base44.asServiceRole.entities.Business.update(business.id, {
                            temporary_image_pre_expiry_notified_at: now.toISOString()
                        });
                        preExpirySent++;
                        if (res?.data?.deferred) deferred++;
                    } else {
                        console.error(`Failed to send pre-expiry notification for ${business.id}:`, res?.data?.error || res?.data?.status);
                    }
                }
            }

            // התראה לאחר פקיעה — המבצע הוסר מהאתר.
            // נשלחת רק בחלון של עד 3 ימים מהפקיעה — מבצעים שפגו מזמן (ניקוי היסטורי) לא מקבלים מייל.
            const daysSinceExpiry = -msRemaining / DAY_MS;
            if (msRemaining <= 0) {
                const postNotified = business.temporary_image_last_notification_sent
                    ? new Date(business.temporary_image_last_notification_sent)
                    : null;
                const alreadyNotifiedThisCycle = postNotified && postNotified >= expiry;

                if (notifEnabled && !alreadyNotifiedThisCycle && daysSinceExpiry <= 3) {
                    const res = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                        to: business.owner_email,
<<<<<<< HEAD
                        subject: `הפרסום של המבצע בעסק "${business.name}" הוסר — כך מחזירים אותו`,
                        html: expiredEmail(business),
                        from_name: 'מ׳חדש - התראת מבצע',
=======
                        subject: `הפרסום של המבצע שפרסמת בעסק "${business.name}" הוסר — כך מחזירים אותו`,
                        html: expiredEmail(business, await createPromoExtendLinks(business.id)),
                        from_name: 'פרסום המונים - התראת מבצע',
>>>>>>> 0ba6f674259807fc4bb76065602bb503e056bcd6
                        reply_to: 'info@pirsum-hamonim.com',
                        business_id: business.id,
                        business_name: business.name,
                        email_type: 'promo_expired',
                        defer_if_restricted: true
                    });

                    if (res?.data?.success) {
                        await base44.asServiceRole.entities.Business.update(business.id, {
                            temporary_image_last_notification_sent: now.toISOString()
                        });
                        expiredSent++;
                        if (res?.data?.deferred) deferred++;
                    } else {
                        console.error(`Failed to send expired notification for ${business.id}:`, res?.data?.error || res?.data?.status);
                    }
                }

                // ניקוי תוקף לאחר 3 ימים (התנהגות קיימת — ה-URL נשמר לשימוש עתידי)
                if (daysSinceExpiry > 3) {
                    await base44.asServiceRole.entities.Business.update(business.id, {
                        temporary_image_expiry_date: null
                    });
                    expiredCleared++;
                }
            }
        }

        return Response.json({
            success: true,
            businessesWithPromo: withPromo.length,
            preExpirySent,
            expiredSent,
            deferred,
            expiredCleared
        });

    } catch (error) {
        console.error('Error in checkExpiredTemporaryImages:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});