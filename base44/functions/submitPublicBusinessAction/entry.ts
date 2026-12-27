import { createClientFromRequest } from 'npm:@base44/sdk@0.8.41';
import { escapeHtml } from '../../shared/escapeHtml.ts';
import { normalizeEmail, ownershipReason, requestIp } from '../../shared/businessOwnership.ts';
import { trackMarketingEvent } from '../../shared/marketingEvents.ts';

/**
 * פעולות ציבוריות בדף העסק: שליחת הודעה לבעל העסק והוספת המלצה.
 * מייל בעל העסק נשלף בצד השרת בלבד — הוא כבר אינו נחשף לקוראים אנונימיים.
 */
const APP_URL = 'https://pirsum-hamonim.com';

export default async function (req: Request): Promise<Response> {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json().catch(() => ({}));
        const type = String(body.type || '');
        const businessId = String(body.business_id || '');

        if (!businessId) {
            return Response.json({ error: 'Missing business_id' }, { status: 400 });
        }

        const found = await base44.asServiceRole.entities.Business.filter({ id: businessId });
        const business = Array.isArray(found) ? found[0] : (found?.items || [])[0];
        if (!business) {
            return Response.json({ error: 'Business not found' }, { status: 404 });
        }

        let ownerEmail = String(business.owner_email || '').trim();
        // גיבוי: אם לעסק לא הוגדר owner_email — משתמשים במייל של יוצר העסק
        if (!ownerEmail && business.created_by) {
            const creator = await base44.asServiceRole.entities.User.filter({ id: business.created_by }).catch(() => []);
            ownerEmail = String(creator?.[0]?.email || '').trim();
        }
        const businessName = business.name || '';

        if (type === 'contact') {
            const senderName = String(body.sender_name || '').trim();
            const senderEmail = String(body.sender_email || '').trim();
            const message = String(body.message || '').trim();

            if (!senderName || !senderEmail || !message) {
                return Response.json({ error: 'Missing required fields' }, { status: 400 });
            }

            const created = await base44.asServiceRole.entities.ContactMessage.create({
                business_id: business.id,
                business_name: businessName,
                business_owner_email: ownerEmail,
                sender_name: senderName,
                sender_email: senderEmail,
                message,
                status: 'pending',
                sent_date: new Date().toISOString()
            });

            // מדידת שיווק: פניית לקוח חדשה — ללא תוכן ההודעה ופרטים אישיים
            trackMarketingEvent(base44, 'business_inquiry_submitted', { business_id: business.id });

            // שליחה מיידית לבעל העסק — הכתובת נקבעת בצד השרת לפי owner_email של העסק
            let ownerNotified = false;
            if (ownerEmail) {
                const safeName = escapeHtml(senderName);
                const safeSenderEmail = escapeHtml(senderEmail);
                const safeBody = escapeHtml(message).replace(/\n/g, '<br>');
                const safeBusinessName = escapeHtml(businessName);
                const subject = `הודעה חדשה מלקוח פוטנציאלי - ${businessName}`;
                const fromName = 'פרסום המונים - הודעת לקוח';
                const html = `
                    <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #0f172a;">קיבלת הודעה חדשה מאתר פרסום המונים</h2>
                        <p>לקוח פוטנציאלי שלח אליך הודעה לגבי העסק שלך: <strong>${safeBusinessName}</strong></p>
                        <hr>
                        <p><strong>שם השולח:</strong> ${safeName}</p>
                        <p><strong>אימייל השולח:</strong> ${safeSenderEmail}</p>
                        <p><strong>תוכן ההודעה:</strong></p>
                        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; margin: 15px 0; color: #334155;">
                            ${safeBody}
                        </div>
                        <hr>
                        <p>תוכל להשיב לשולח ישירות במייל: <a href="mailto:${safeSenderEmail}" style="color: #0d9488; text-decoration: none;">${safeSenderEmail}</a></p>
                        <p style="font-size: 12px; color: #666; margin-top: 20px;">💡 טיפ: לחיצה על "תשובה" תשלח את המייל ישירות ללקוח.</p>
                    </div>`;

                try {
                    const sendRes = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                        to: ownerEmail,
                        subject,
                        html,
                        from_name: fromName,
                        reply_to: senderEmail,
                        business_id: business.id,
                        business_name: businessName,
                        email_type: 'message'
                    });
                    const result = sendRes?.data || sendRes;
                    ownerNotified = result?.success === true;

                    if (ownerNotified) {
                        await base44.asServiceRole.entities.ContactMessage.update(created.id, {
                            status: 'approved',
                            approved_date: new Date().toISOString(),
                            sent_subject: subject,
                            sent_html: html,
                            sent_from_name: fromName
                        });
                    } else {
                        console.error('Owner email not sent:', result?.error || 'unknown error');
                    }
                } catch (err) {
                    console.error('Failed to email business owner:', err);
                }
            }

            return Response.json({ success: true, id: created?.id || null, owner_notified: ownerNotified });
        }

        if (type === 'recommendation') {
            const user = await base44.auth.me().catch(() => null);
            if (!user?.email) {
                return Response.json({ error: 'Unauthorized' }, { status: 401 });
            }

            const displayName = String(body.display_name || '').trim();
            const comment = String(body.comment || '').trim();
            const rating = Number(body.rating);

            if (!displayName || !comment || !(rating >= 1 && rating <= 5)) {
                return Response.json({ error: 'Missing required fields' }, { status: 400 });
            }

            const fingerprint = String(body.fingerprint || '').slice(0, 100);

            // בדיקת בעלות בצד השרת — לא סומכים על המסך. owned_marker = הסימון שנשמר בדפדפן של בעל העסק
            if (body.owned_marker === true || ownershipReason(business, user, fingerprint)) {
                return Response.json({ error: 'owner' }, { status: 403 });
            }

            // המלצה אחת לכל אדם לכל עסק
            const previous = await base44.asServiceRole.entities.Recommendation.filter({ business_id: business.id });
            const previousList = Array.isArray(previous) ? previous : (previous?.items || []);
            const myEmail = normalizeEmail(user.email);
            if (previousList.some((r: any) => normalizeEmail(r.user_email) === myEmail)) {
                return Response.json({ error: 'duplicate' }, { status: 409 });
            }

            const created = await base44.asServiceRole.entities.Recommendation.create({
                submitter_fingerprint: fingerprint,
                submitter_ip: requestIp(req),
                business_id: business.id,
                business_name: businessName,
                business_owner_email: ownerEmail,
                user_email: user.email,
                display_name: displayName,
                rating,
                comment,
                allow_messages: body.allow_messages === true,
                business_owner_approved: false,
                admin_approved: false
            });

            // מדידת שיווק: המלצה חדשה שנשלחה (לא אישורים או עדכונים) — ללא פרטים אישיים
            trackMarketingEvent(base44, 'business_recommendation_submitted', { business_id: business.id });

            // התראה לבעל העסק — הכתובת נקבעת בשרת
            if (ownerEmail) {
                const safeName = escapeHtml(displayName);
                const safeComment = escapeHtml(comment).replace(/\n/g, '<br>');
                const safeBusinessName = escapeHtml(businessName);
                try {
                    await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                        to: ownerEmail,
                        subject: `המלצה חדשה על העסק "${safeBusinessName}" ממתינה לאישורך`,
                        from_name: 'פרסום המונים - המלצה חדשה',
                        html: `
                        <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                            <h2 style="color: #8b5cf6;">קיבלת המלצה חדשה! 🌟</h2>
                            <p>שלום,</p>
                            <p><strong>${safeName}</strong> כתב/ה המלצה על העסק שלך <strong>"${safeBusinessName}"</strong>.</p>
                            <div style="background: #f3f4f6; border-radius: 12px; padding: 20px; margin: 20px 0;">
                                <div style="margin-bottom: 10px;"><strong>דירוג:</strong> ${'⭐'.repeat(rating)}</div>
                                <div><strong>תוכן ההמלצה:</strong><p style="margin-top: 8px; color: #1f2937;">${safeComment}</p></div>
                            </div>
                            <div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 16px; margin: 20px 0;">
                                <p style="color: #92400e; margin: 0;">⚠️ <strong>דרוש אישור:</strong> כדי שההמלצה תופיע בעמוד העסק שלך, עליך לאשר אותה תחילה בלוח הבקרה.</p>
                            </div>
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="${APP_URL}/Dashboard" style="background: #8b5cf6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">אשר את ההמלצה בלוח הבקרה</a>
                            </div>
                            <p style="color: #9ca3af; font-size: 12px;">לאחר אישורך, ההמלצה תועבר למנהל האתר לאישור סופי.</p>
                        </div>`
                    });
                } catch (err) {
                    console.error('Failed to notify business owner about recommendation:', err);
                }
            }

            return Response.json({ success: true, id: created?.id || null });
        }

        return Response.json({ error: 'Unknown type' }, { status: 400 });
    } catch (error) {
        console.error('submitPublicBusinessAction error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}