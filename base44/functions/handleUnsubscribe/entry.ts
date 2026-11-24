import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { escapeHtml } from '../../shared/escapeHtml.ts';
import { kicker, h1, p, infoBox } from '../../shared/mchadashEmail.ts';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        let email, reason;
        try {
            const body = await req.json();
            email = body.email;
            reason = body.reason || '';
        } catch (parseError) {
            console.error('Failed to parse request body:', parseError);
            return Response.json({ error: 'Invalid request body' }, { status: 400 });
        }

        if (!email) {
            return Response.json({ error: 'Missing email parameter' }, { status: 400 });
        }

        // בדיקה אם המייל כבר ברשימת ביטול ההרשמה
        const existing = await base44.asServiceRole.entities.UnsubscribeList.filter({ email });
        
        if (existing.length === 0) {
            // הוספת המייל לרשימת ביטול ההרשמה
            await base44.asServiceRole.entities.UnsubscribeList.create({
                email,
                unsubscribe_date: new Date().toISOString(),
                unsubscribe_reason: reason
            });

            // שליחת התראה למנהל (escape של קלט המשתמש למניעת הזרקת HTML)
            try {
                const safeEmail = escapeHtml(email);
                const safeReason = escapeHtml(reason);
                // גוף בלבד — sendEmailViaResend עוטף אותו במעטפת מ׳חדש (generateEmailTemplate)
                const infoRows: [string, string][] = [['כתובת מייל', safeEmail]];
                if (safeReason) infoRows.push(['סיבה', safeReason]);
                infoRows.push(['תאריך', new Date().toLocaleString('he-IL')]);
                const emailContent = [
                    kicker('התראת מערכת'),
                    h1('ביטול הרשמה למיילים'),
                    p('נמען הסיר את עצמו מרשימת התפוצה:'),
                    infoBox(infoRows),
                    p('מייל זה לא יקבל יותר הודעות מהמערכת.', { muted: true, small: true }),
                ].join('');

                await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                    to: 'g504155003@gmail.com',
                    subject: `ביטול הרשמה - ${safeEmail}`,
                    html: emailContent,
                    from_name: 'מ׳חדש - מערכת',
                    admin_copy: true
                });
            } catch (emailError) {
                console.error('Failed to send admin notification:', emailError);
            }
        }

        return Response.json({ 
            success: true, 
            message: 'ביטול ההרשמה בוצע בהצלחה',
            email 
        });
    } catch (error) {
        console.error('Error in handleUnsubscribe:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});