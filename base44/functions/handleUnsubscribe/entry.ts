import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';
import { escapeHtml } from '../../shared/escapeHtml.ts';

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
                const emailContent = `
                    <div dir="rtl" style="font-family: Arial, sans-serif; padding: 20px;">
                        <h2 style="color: #8b5cf6;">ביטול הרשמה למיילים</h2>
                        <p>נמען הסיר את עצמו מרשימת התפוצה:</p>
                        <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 15px 0;">
                            <p><strong>כתובת מייל:</strong> ${safeEmail}</p>
                            ${safeReason ? `<p><strong>סיבה:</strong> ${safeReason}</p>` : ''}
                            <p><strong>תאריך:</strong> ${new Date().toLocaleString('he-IL')}</p>
                        </div>
                        <p style="color: #6b7280; font-size: 14px;">מייל זה לא יקבל יותר הודעות מהמערכת.</p>
                    </div>
                `;

                await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                    to: 'g504155003@gmail.com',
                    subject: `ביטול הרשמה - ${safeEmail}`,
                    html: emailContent,
                    from_name: 'פרסום המונים - מערכת',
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