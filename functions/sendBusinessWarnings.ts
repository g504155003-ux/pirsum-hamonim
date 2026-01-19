import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { differenceInDays, addDays } from 'npm:date-fns@3.6.0';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        
        // בדוק אם היום הוא יום איסור שליחה
        const restrictedDates = await base44.asServiceRole.entities.RestrictedDate.list();
        const isRestricted = restrictedDates.some(rd => rd.date === todayStr);
        
        if (isRestricted) {
            return Response.json({ 
                success: true, 
                message: 'לא נשלחו התראות - יום שישי/שבת/חג/ערב חג',
                sentWarnings: 0
            });
        }
        
        // טען את כל העסקים הפעילים
        const businesses = await base44.asServiceRole.entities.Business.filter({ is_active: true });
        let sentWarnings = 0;
        
        for (const business of businesses) {
            // דלג על עסקים ללא תאריך התחלה
            if (!business.current_month_start_date) continue;
            
            const monthStart = new Date(business.current_month_start_date);
            const savedRecipients = business.saved_recipients_for_next_month || 0;
            const extraDays = Math.floor(savedRecipients / 7) * 30;
            const monthEnd = addDays(monthStart, 30 + extraDays);
            const daysRemaining = differenceInDays(monthEnd, now);
            
            // בדוק אם התראה כבר נשלחה היום
            const lastWarningSent = business.last_warning_sent_date ? new Date(business.last_warning_sent_date) : null;
            const hoursSinceLastWarning = lastWarningSent ? (now - lastWarningSent) / (1000 * 60 * 60) : 999;
            
            // אל תשלח יותר מהתראה אחת ב-24 שעות
            if (hoursSinceLastWarning < 24) continue;
            
            try {
                // התראה: נשארו 3 ימים או פחות (אבל העסק עדיין פעיל)
                if (daysRemaining > 0 && daysRemaining <= 3 && business.last_warning_type !== '3_days_left') {
                    // שימוש בפונקציית המייל החדשה עם הטמפלט
                    await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                        to: business.created_by,
                        subject: `⏰ התראה: נשארו ${daysRemaining} ימים לסיום הפרסום של "${business.name}"`,
                        html: `
                            <h2 style="color: #f59e0b;">⏰ התראת תזכורת</h2>
                            <p>שלום,</p>
                            <p>זו תזכורת שחודש הפרסום של העסק שלך <strong>"${business.name}"</strong> מסתיים בקרוב.</p>
                            
                            <div style="background-color: #fffbeb; border: 1px solid #fcd34d; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                                <h3 style="color: #92400e; margin-top: 0; margin-bottom: 8px;">נשארו רק ${daysRemaining} ימים!</h3>
                                <p style="font-size: 16px; color: #78350f; margin: 0;">כדי לשמור על העסק שלך פעיל, עליך לשלוח פרסום ל-7 נמענים חדשים.</p>
                            </div>
                            
                            <h3 style="color: #0d9488;">מה קורה אם לא אשלח פרסום?</h3>
                            <p>אם לא תשלח פרסום ל-7 נמענים עד תום התקופה, העסק שלך יוסר מהאתר ולא יהיה גלוי ללקוחות פוטנציאליים.</p>
                            
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="${Deno.env.get('BASE44_APP_URL') || 'https://pirsum-hamonim.com'}/Dashboard" style="background: #0d9488; color: white; padding: 15px 30px; text-decoration: none; border-radius: 50px; display: inline-block; font-weight: bold; font-size: 16px;">
                                    שלח פרסום עכשיו
                                </a>
                            </div>
                            
                            <p>תודה שאתה חלק מקהילת "פרסום המונים"!</p>
                        `,
                        from_name: 'פרסום המונים'
                    });
                    
                    await base44.asServiceRole.entities.Business.update(business.id, {
                        last_warning_sent_date: now.toISOString(),
                        last_warning_type: '3_days_left'
                    });
                    
                    sentWarnings++;
                }
                
                // התראה: העסק פג תוקפו
                if (daysRemaining <= 0 && business.last_warning_type !== 'expired') {
                    await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                        to: business.created_by,
                        subject: `🚨 דחוף: פרסום העסק "${business.name}" הסתיים`,
                        html: `
                            <h2 style="color: #dc2626;">🚨 פרסום העסק שלך הסתיים</h2>
                            <p>שלום,</p>
                            <p>חודש הפרסום של העסק <strong>"${business.name}"</strong> הסתיים.</p>
                            
                            <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                                <h3 style="color: #991b1b; margin-top: 0; margin-bottom: 8px;">העסק שלך אינו מופיע יותר באתר</h3>
                                <p style="font-size: 16px; color: #7f1d1d; margin: 0;">לקוחות פוטנציאליים לא יכולים למצוא אותך כרגע.</p>
                            </div>
                            
                            <h3 style="color: #0d9488;">איך אני מחזיר את העסק לאוויר?</h3>
                            <p>כדי להחזיר את העסק לאתר ולהמשיך לקבל חשיפה:</p>
                            <ol style="font-size: 16px; line-height: 1.8;">
                                <li>היכנס ללוח הבקרה שלך</li>
                                <li>שלח פרסום ל-7 נמענים חדשים</li>
                                <li>העסק יחזור להיות פעיל ל-30 יום נוספים</li>
                            </ol>
                            
                            <div style="text-align: center; margin: 30px 0;">
                                <a href="${Deno.env.get('BASE44_APP_URL') || 'https://pirsum-hamonim.com'}/Dashboard" style="background: #dc2626; color: white; padding: 15px 30px; text-decoration: none; border-radius: 50px; display: inline-block; font-weight: bold; font-size: 16px;">
                                    חזור לפרסום עכשיו!
                                </a>
                            </div>
                            
                            <p style="font-size: 14px; color: #666;">💡 <strong>טיפ:</strong> כדי למנוע מצב זה בעתיד, אפשר לשלוח פרסומים מוקדם יותר ולשמור נמענים נוספים לחודש הבא.</p>
                        `,
                        from_name: 'פרסום המונים'
                    });
                    
                    await base44.asServiceRole.entities.Business.update(business.id, {
                        last_warning_sent_date: now.toISOString(),
                        last_warning_type: 'expired'
                    });
                    
                    sentWarnings++;
                }
                
            } catch (error) {
                console.error(`Failed to send warning for business ${business.id}:`, error);
            }
        }
        
        return Response.json({ 
            success: true, 
            message: `נשלחו ${sentWarnings} התראות`,
            sentWarnings,
            date: todayStr
        });
        
    } catch (error) {
        return Response.json({ 
            success: false, 
            error: error.message 
        }, { status: 500 });
    }
});