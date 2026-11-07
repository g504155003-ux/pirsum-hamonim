import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { generateEmailTemplate } from '../../shared/emailTemplate.ts';
import { isSendRestrictedToday } from '../../shared/sendRestrictions.ts';
import { createOpenToken, pixelHtmlForToken, injectPixel, linkSourceId, wrapLinksForTracking } from '../../shared/emailTracking.ts';
import { isServiceIdentity } from '../../shared/authGuards.ts';
import { createNotifPrefsToken } from '../../shared/notifPrefsToken.ts';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);

        // אבטחה: השליחה מותרת רק למשתמש מחובר או לקריאה פנימית של המערכת (זהות שירות).
        // חוסם ניצול של הפונקציה כרליי מיילים פתוח לגורמים חיצוניים.
        const caller = await base44.auth.me().catch(() => null);
        if (!caller || (!isServiceIdentity(caller) && !caller.role)) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { to: rawTo, subject, html, from_name = 'פרסום המונים', business_email: rawBusinessEmail, reply_to: rawReplyTo, hide_automated_message, raw_html, business_id, business_name, email_type, tracking, defer_if_restricted, admin_copy } = await req.json();
        
        // Strip Unicode bidi control characters (U+202A-202E, U+200E-200F, U+2066-2069)
        // These invisible chars sneak in from RTL inputs and cause Resend to reject the email
        const stripBidi = (str) => (typeof str === 'string') ? str.replace(/[\u202a\u202b\u202c\u202d\u202e\u200e\u200f\u2066\u2067\u2068\u2069]/g, '').trim() : str;
        
        const to = stripBidi(rawTo);
        const business_email = stripBidi(rawBusinessEmail);
        const reply_to = stripBidi(rawReplyTo);
        
        if (!to || !subject || !html) {
            return Response.json(
                { error: 'Missing required parameters: to, subject, html' }, 
                { status: 400 }
            );
        }

        const unsubscribed = await base44.asServiceRole.entities.UnsubscribeList.filter({ email: to });
        if (unsubscribed.length > 0) {
            return Response.json({
                success: false,
                status: 'unsubscribed',
                messageId: null,
                to: to,
                error: 'Email address has unsubscribed'
            });
        }
        
        // דחייה אוטומטית — רק למיילים שסומנו defer_if_restricted (מיילי מערכת אוטומטיים, כמו אישור עסק).
        // ביום איסור שליחה המייל נשמר ויישלח אוטומטית ביום המותר הבא (dispatchPendingAutomaticEmails).
        if (defer_if_restricted) {
            const restricted = await isSendRestrictedToday(base44);
            if (restricted) {
                await base44.asServiceRole.entities.PendingAutomaticEmail.create({
                    to_email: to,
                    subject,
                    html,
                    from_name: from_name || null,
                    reply_to: reply_to || business_email || null,
                    business_id: business_id || null,
                    business_name: business_name || null,
                    email_type: email_type || null,
                    is_raw_html: Boolean(raw_html),
                    status: 'pending',
                    deferred_at: new Date().toISOString()
                });
                return Response.json({
                    success: true,
                    deferred: true,
                    messageId: null,
                    to: to,
                    message: 'המייל נשמר ויישלח אוטומטית ביום השליחה המותר הבא'
                });
            }
        }

        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
        
        if (!RESEND_API_KEY) {
            return Response.json(
                { error: 'RESEND_API_KEY is not configured in app secrets' }, 
                { status: 500 }
            );
        }

        // קישור ההסרה נושא טוקן חתום — מאפשר לבעל המייל לנהל העדפות ללא התחברות, מבלי שגורם זר יוכל לשנותן
        const notifPrefsToken = await createNotifPrefsToken(to);
        const unsubscribeUrl = `https://pirsum-hamonim.com/unsubscribe?email=${encodeURIComponent(to)}&t=${encodeURIComponent(notifPrefsToken)}`;
        
        // אם raw_html=true - שלח את ה-HTML כמות שהוא (ללא תבנית)
        const styledHtml = raw_html ? html : generateEmailTemplate(html, unsubscribeUrl, subject, hide_automated_message);
        // מעקב פתיחות — פיקסל תחקור
        let trackingToken = null;
        let finalHtml = styledHtml;
        const trk = tracking || null;
        if (trk && trk.source_type && trk.owner_email) {
            try {
                trackingToken = await createOpenToken(base44, trk.source_type, to, trk.owner_email, trk.business_id || null);
                if (trk.source_id) await linkSourceId(base44, trackingToken, trk.source_id);
                finalHtml = wrapLinksForTracking(injectPixel(styledHtml, pixelHtmlForToken(trackingToken)), trackingToken);
            } catch (e) { console.error('tracking pixel setup failed:', e); }
        }

        // אם יש מייל של בעל העסק - הצג אותו בשם השולח ועדכן את Reply-To
        const displayName = business_email
            ? `${from_name} (${business_email}) דרך פרסום המונים`
            : from_name;

        const replyToAddress = reply_to || business_email || 'info@pirsum-hamonim.com';

        // עותק למנהל הנוסף נשלח רק כאשר השליחה מוגדרת כהתראת מנהל (admin_copy: true).
        // מייל רגיל הממוען לכתובת המנהל נשלח אך ורק לכתובת שאליה הוא ממוען.
        const ccList = admin_copy && to !== 'chevijega@gmail.com' ? ['chevijega@gmail.com'] : [];

        const emailData = {
            from: `${displayName} <info@pirsum-hamonim.com>`,
            to: [to],
            subject: subject,
            html: finalHtml,
            reply_to: [replyToAddress],
            ...(ccList.length > 0 && { cc: ccList })
        };

        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${RESEND_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(emailData)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            
            if (errorData.name === 'validation_error' || response.status === 422) {
                return Response.json({
                    success: false,
                    status: 'bounced',
                    messageId: null,
                    to: to,
                    error: errorData.message || 'Invalid email address'
                });
            }
            
            return Response.json(
                { 
                    success: false,
                    status: 'error',
                    error: `Resend API error: ${response.status}`,
                    details: errorData
                }, 
                { status: response.status }
            );
        }

        const data = await response.json();
        const emailId = data.id;

        await new Promise(resolve => setTimeout(resolve, 2000));

        const statusResponse = await fetch(`https://api.resend.com/emails/${emailId}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${RESEND_API_KEY}`,
                'Content-Type': 'application/json'
            }
        });

        let emailStatus = 'sent';
        if (statusResponse.ok) {
            const statusData = await statusResponse.json();
            emailStatus = statusData.last_event || 'sent';
        }

        // רישום המייל ביומן התקשורת (AdminEmail) דרך asServiceRole — כדי שיופיע בלוח הבקרה הניהולי
        // גם מיילים פרסומיים/בקשת המלצה שנשלחו דרך Resend. תוכן ה-HTML המדויק שנשלח נשמר לתצוגת "פרטים מלאים".
        let adminRecId = null;
        try {
            if (business_id && email_type) {
                adminRecId = (await base44.asServiceRole.entities.AdminEmail.create({
                    business_id,
                    business_name: business_name || null,
                    to_email: to,
                    subject,
                    email_type,
                    send_method: 'resend',
                    html_body: styledHtml,
                    from_name: from_name || null,
                    reply_to: replyToAddress || null,
                    resend_email_id: emailId || null,
                    sent_at: new Date().toISOString(),
                    ...(emailStatus === 'delivered' ? { delivered_at: new Date().toISOString() } : {}),
                    ...(emailStatus === 'bounced' ? { bounced_at: new Date().toISOString() } : {}),
                }))?.id || null;
            }
            if (trackingToken && adminRecId && !(tracking && tracking.source_id)) {
                await linkSourceId(base44, trackingToken, adminRecId);
            }
        } catch (logErr) {
            console.error('Failed to log Resend email to AdminEmail:', logErr);
        }

        return Response.json({
            success: true,
            status: emailStatus,
            messageId: emailId,
            to: to,
            lastEvent: emailStatus
        });

    } catch (error) {
        console.error('Failed to send email via Resend:', error);
        return Response.json(
            { 
                success: false,
                status: 'error',
                error: error.message || 'Failed to send email' 
            }, 
            { status: 500 }
        );
    }
});