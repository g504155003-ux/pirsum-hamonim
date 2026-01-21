import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // אימות שרק מנהל יכול להריץ את הפונקציה
        const user = await base44.auth.me();
        if (user?.role !== 'admin') {
            return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }
        
        const now = new Date();
        
        // מצא כל העסקים עם תמונה זמנית שפגה תוקף
        const allBusinesses = await base44.asServiceRole.entities.Business.list();
        const expiredBusinesses = allBusinesses.filter(business => 
            business.temporary_image_url && 
            business.temporary_image_expiry_date && 
            new Date(business.temporary_image_expiry_date) <= now
        );
        
        let notificationsSent = 0;
        let imagesCleared = 0;
        
        for (const business of expiredBusinesses) {
            // בדוק אם כבר נשלחה התראה ב-24 שעות האחרונות
            const lastNotification = business.temporary_image_last_notification_sent 
                ? new Date(business.temporary_image_last_notification_sent) 
                : null;
            
            const shouldSendNotification = !lastNotification || 
                (now - lastNotification) > (24 * 60 * 60 * 1000);
            
            if (shouldSendNotification && business.created_by) {
                try {
                    // שלח מייל לבעל העסק - השתמש בפונקציה המרכזית לשליחת מיילים
                    await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                        to: business.created_by,
                        subject: `⏰ התמונה הזמנית של העסק "${business.name}" הסתיימה`,
                        html: `
                            <div dir="rtl" style="font-family: 'Assistant', sans-serif; padding: 20px;">
                                <h2 style="color: #f59e0b;">⏰ תזכורת - התמונה הזמנית הסתיימה</h2>
                                <p>שלום,</p>
                                <p>התמונה הזמנית של העסק שלך <strong>"${business.name}"</strong> הגיעה לתאריך התפוגה ולא מוצגת יותר בדף העסק.</p>
                                
                                <div style="background-color: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                                    <h3 style="color: #92400e; margin-top: 0;">רוצה להמשיך להציג את המבצע?</h3>
                                    <p style="color: #78350f;">התמונה נשמרה בטופס העסק שלך ותוכל להפעיל אותה שוב או להעלות תמונה חדשה.</p>
                                </div>
                                
                                <h3 style="color: #0d9488;">מה אפשר לעשות?</h3>
                                <ul style="line-height: 2;">
                                    <li>להפעיל שוב את אותה תמונה עם תקופה חדשה</li>
                                    <li>להעלות תמונה חדשה למבצע אחר</li>
                                    <li>להחליף את התמונה בתמונה מעודכנת</li>
                                </ul>
                                
                                <div style="text-align: center; margin: 30px 0;">
                                    <a href="${Deno.env.get('APP_URL') || 'https://pirsum-hamonim.com'}/Dashboard" style="background: #0d9488; color: white; padding: 15px 30px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 6px -1px rgba(13, 148, 136, 0.2);">
                                        עדכן תמונה זמנית
                                    </a>
                                </div>
                                
                                <p>בהצלחה,<br>צוות פרסום המונים</p>
                            </div>
                        `,
                        from_name: 'פרסום המונים - תזכורת אוטומטית'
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