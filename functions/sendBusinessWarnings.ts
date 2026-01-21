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
                    await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                        to: business.created_by,
                        subject: `⏰ התראה: נשארו ${daysRemaining} ימים לסיום הפרסום של "${business.name}"`,
                        html: `
                            <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.6;">
                                <h2 style="color: #f59e0b;">⏰ התראת תזכורת</h2>
                                <p>שלום,</p>
                                <p>זו תזכורת שחודש הפרסום של העסק שלך <strong>"${business.name}"</strong> מסתיים בקרוב.</p>
                                
                                <div style="background-color: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                                    <h3 style="color: #92400e; margin-top: 0;">נשארו רק ${daysRemaining} ימים!</h3>
                                    <p style="font-size: 18px; color: #78350f;">כדי לשמור על העסק שלך פעיל, עליך לשלוח פרסום ל-7 נמענים חדשים.</p>
                                </div>
                                
                                <h3 style="color: #0d9488;">מה קורה אם לא אשלח פרסום?</h3>
                                <p>אם לא תשלח פרסום ל-7 נמענים עד תום התקופה, העסק שלך יוסר מהאתר ולא יהיה גלוי ללקוחות פוטנציאליים.</p>
                                
                                <div style="text-align: center; margin: 30px 0;">
                                    <a href="${Deno.env.get('BASE44_APP_URL') || 'https://pirsumhamonim.base44.app'}/Dashboard" style="background: #0d9488; color: white; padding: 15px 30px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 6px -1px rgba(13, 148, 136, 0.2);">
                                        שלח פרסום עכשיו
                                    </a>
                                </div>
                                
                                <p>תודה שאתה חלק מקהילת "פרסום המונים"!</p>
                                <p>בהצלחה,<br>צוות פרסום המונים</p>
                            </div>
                        `,
                        from_name: 'פרסום המונים - התראה אוטומטית'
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
                            <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.6;">
                                <h2 style="color: #dc2626;">🚨 פרסום העסק שלך הסתיים</h2>
                                <p>שלום,</p>
                                <p>חודש הפרסום של העסק <strong>"${business.name}"</strong> הסתיים.</p>
                                
                                <div style="background-color: #fee2e2; border: 2px solid #dc2626; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center;">
                                    <h3 style="color: #991b1b; margin-top: 0;">העסק שלך אינו מופיע יותר באתר</h3>
                                    <p style="font-size: 18px; color: #7f1d1d;">לקוחות פוטנציאליים לא יכולים למצוא אותך כרגע.</p>
                                </div>
                                
                                <h3 style="color: #0d9488;">איך אני מחזיר את העסק לאוויר?</h3>
                                <p>כדי להחזיר את העסק לאתר ולהמשיך לקבל חשיפה:</p>
                                <ol style="font-size: 16px; line-height: 2;">
                                    <li>היכנס ללוח הבקרה שלך</li>
                                    <li>שלח פרסום ל-7 נמענים חדשים</li>
                                    <li>העסק יחזור להיות פעיל ל-30 יום נוספים</li>
                                </ol>
                                
                                <div style="text-align: center; margin: 30px 0;">
                                    <a href="${Deno.env.get('BASE44_APP_URL') || 'https://pirsumhamonim.base44.app'}/Dashboard" style="background: #ef4444; color: white; padding: 15px 30px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 6px -1px rgba(239, 68, 68, 0.2);">
                                        חזור לפרסום עכשיו!
                                    </a>
                                </div>
                                
                                <p style="font-size: 14px; color: #666;">💡 <strong>טיפ:</strong> כדי למנע מצב זה בעתיד, אפשר לשלוח פרסומים מוקדם יותר ולשמור נמענים נוספים לחודש הבא.</p>
                                
                                <p>אנחנו כאן לעזור!<br>צוות פרסום המונים</p>
                            </div>
                        `,
                        from_name: 'פרסום המונים - התראה חשובה'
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