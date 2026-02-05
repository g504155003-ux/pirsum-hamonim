import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
        
        const now = new Date();
        
        // מצא כל העסקים עם תמונה זמנית שפגה תוקף (מביא את כולם ומסנן - אופטימיזציה עתידית: סינון בצד השרת)
        const allBusinesses = await base44.asServiceRole.entities.Business.list({ limit: 1000 }); 
        const expiredBusinesses = allBusinesses.filter(business => 
            business.temporary_image_url && 
            business.temporary_image_expiry_date && 
            new Date(business.temporary_image_expiry_date) <= now
        );
        
        let notificationsSent = 0;
        let imagesCleared = 0;
        
        // עיבוד ב-Batches כדי למנוע עומס (TIME_LIMIT)
        const BATCH_SIZE = 5;
        for (let i = 0; i < expiredBusinesses.length; i += BATCH_SIZE) {
            const batch = expiredBusinesses.slice(i, i + BATCH_SIZE);
            
            await Promise.all(batch.map(async (business) => {
                // בדוק אם כבר נשלחה התראה ב-24 שעות האחרונות
                const lastNotification = business.temporary_image_last_notification_sent 
                    ? new Date(business.temporary_image_last_notification_sent) 
                    : null;
                
                const shouldSendNotification = !lastNotification || 
                    (now - lastNotification) > (24 * 60 * 60 * 1000);
                
                if (shouldSendNotification && business.created_by) {
                    try {
                        // שלח מייל לבעל העסק באמצעות הפונקציה החדשה והמעוצבת
                        await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                            to: business.created_by,
                            subject: `⏰ התמונה הזמנית של העסק "${business.name}" הסתיימה`,
                            html: `
                                <h1 style="color: #f59e0b; font-size: 28px; font-weight: 800; margin: 0 0 16px 0;">תזכורת: תוקף התמונה פג</h1>
                                <p>שלום,</p>
                                <p>התמונה הזמנית של העסק שלך <strong>"${business.name}"</strong> הגיעה לתאריך התפוגה ולא מוצגת יותר בדף העסק.</p>
                                
                                <div style="padding: 20px; border-radius: 12px; margin: 24px 0; border-right: 4px solid #f59e0b; background-color: #fffbeb;">
                                    <h3 style="color: #92400e; margin: 0 0 5px 0;">רוצה להמשיך להציג את המבצע?</h3>
                                    <p style="color: #78350f; margin: 0;">התמונה נשמרה בטופס העסק שלך ותוכל להפעיל אותה שוב או להעלות תמונה חדשה.</p>
                                </div>
                                
                                <h3 style="color: #0f172a; margin-top: 24px;">מה אפשר לעשות?</h3>
                                <ul style="line-height: 1.8; color: #334155;">
                                    <li>להפעיל שוב את אותה תמונה עם תקופה חדשה</li>
                                    <li>להעלות תמונה חדשה למבצע אחר</li>
                                    <li>להחליף את התמונה בתמונה מעודכנת</li>
                                </ul>
                                
                                <div style="text-align: center; margin: 30px 0;">
                                    <a href="https://pirsum-hamonim.com/Dashboard" style="display: inline-block; background-color: #14b8a6; color: white; padding: 14px 32px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 18px; box-shadow: 0 4px 10px rgba(20, 184, 166, 0.3); transition: all 0.3s ease;">
                                        עדכן תמונה זמנית
                                    </a>
                                </div>
                            `,
                            from_name: 'פרסום המונים'
                        });
                        
                        // עדכן שההתראה נשלחה
                        await base44.asServiceRole.entities.Business.update(business.id, {
                            temporary_image_last_notification_sent: now.toISOString()
                        });
                        
                        notificationsSent++;
                    } catch (emailError) {
                        console.error(`Failed to send notification for business ${business.id}:`, emailError);
                    }
                }
                
                // הסר את התמונה הזמנית מהצגה (אבל שמור את ה-URL לשימוש עתידי)
                // רק אם עברו יותר מ-3 ימים מתאריך התפוגה
                const daysSinceExpiry = (now - new Date(business.temporary_image_expiry_date)) / (1000 * 60 * 60 * 24);
                if (daysSinceExpiry > 3) {
                    await base44.asServiceRole.entities.Business.update(business.id, {
                        temporary_image_expiry_date: null
                    });
                    imagesCleared++;
                }
            }));
        }
        
        return Response.json({
            success: true,
            expiredBusinesses: expiredBusinesses.length,
            notificationsSent,
            imagesCleared
        });
        
    } catch (error) {
        console.error('Error in checkExpiredTemporaryImages:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});