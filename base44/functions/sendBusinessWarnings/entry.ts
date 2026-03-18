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
            const historyCount = (business.recipients_history || []).length;
            const totalSentValid = historyCount > 0 ? historyCount : (business.total_recipients_sent || 0);
            const monthsEarned = Math.floor(totalSentValid / 7);
            const monthEnd = addDays(monthStart, monthsEarned * 30);
            const daysRemaining = differenceInDays(monthEnd, now);
            
            // בדוק אם התראה כבר נשלחה היום
            const lastWarningSent = business.last_warning_sent_date ? new Date(business.last_warning_sent_date) : null;
            const hoursSinceLastWarning = lastWarningSent ? (now - lastWarningSent) / (1000 * 60 * 60) : 999;
            
            // אל תשלח יותר מהתראה אחת ב-24 שעות
            if (hoursSinceLastWarning < 24) continue;
            
            try {
                // התראה: נשארו 3 ימים או פחות (אבל העסק עדיין פעיל)
                if (daysRemaining > 0 && daysRemaining <= 3 && business.last_warning_type !== '3_days_left') {
                    const emailResult = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                        to: business.created_by,
                        subject: `⏰ התראה: נשארו ${daysRemaining} ימים לסיום הפרסום של "${business.name}"`,
                        html: `
                            <h1 style="color: #f59e0b; font-size: 28px; font-weight: 800; margin: 0 0 16px 0; line-height: 1.2;">תזכורת: הזמן אוזל...</h1>
                            <p>חודש הפרסום של <strong>"${business.name}"</strong> עומד להסתיים.</p>
                            
                            <div style="text-align: center; margin: 30px 0;">
                                <div style="display: inline-block; border: 2px solid #f59e0b; color: #f59e0b; font-size: 24px; font-weight: 800; padding: 10px 20px; border-radius: 8px;">
                                    נותרו ${daysRemaining} ימים בלבד ⏳
                                </div>
                            </div>

                            <div style="padding: 20px; border-radius: 12px; margin: 24px 0; border-right: 4px solid #f59e0b; background-color: #fffbeb;">
                                <strong>למה כדאי להמשיך?</strong><br>
                                העסק שלך צבר החודש <span style="background: #f59e0b; color: white; padding: 0 4px; border-radius: 4px;">${business.view_count || 0}</span> צפיות! חבל לאבד את המומנטום.
                            </div>
                            
                            <p>כדי להמשיך לפרסם, עליך לשלוח את העסק ל-7 נמענים נוספים.</p>

                            <div style="text-align: center;">
                                <a href="${Deno.env.get('BASE44_APP_URL') || 'https://pirsumhamonim.base44.app'}/Dashboard" style="display: inline-block; background-color: #f59e0b; color: white; padding: 14px 32px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 18px; margin-top: 24px; box-shadow: 0 4px 10px rgba(245, 158, 11, 0.3); transition: all 0.3s ease;">
                                    הארך את הפרסום עכשיו
                                </a>
                            </div>
                        `,
                        from_name: 'פרסום המונים - התראה אוטומטית'
                    });
                    
                    if (emailResult?.data?.success) {
                        await base44.asServiceRole.entities.Business.update(business.id, {
                            last_warning_sent_date: now.toISOString(),
                            last_warning_type: '3_days_left'
                        });
                        
                        sentWarnings++;
                    }
                }
                
                // כיבוי עסק שפג תוקפו
                if (daysRemaining < 0 && business.is_active) {
                    await base44.asServiceRole.entities.Business.update(business.id, { is_active: false });
                }

                // התראה: העסק פג תוקפו (רק כשהימים שליליים - כלומר עבר התאריך)
                if (daysRemaining < 0 && business.last_warning_type !== 'expired') {
                    const emailResult = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                        to: business.created_by,
                        subject: `🚨 דחוף: פרסום העסק "${business.name}" הסתיים`,
                        html: `
                            <h1 style="color: #ef4444; font-size: 28px; font-weight: 800; margin: 0 0 16px 0; line-height: 1.2;">הפרסום ירד מהאוויר 🛑</h1>
                            <p>לצערנו, חודש הפרסום של העסק <strong>"${business.name}"</strong> הסתיים.</p>
                            
                            <div style="padding: 20px; border-radius: 12px; margin: 24px 0; border-right: 4px solid #ef4444; background-color: #fef2f2; color: #991b1b;">
                                <h3 style="margin: 0 0 5px 0; font-size: 20px;">המשמעות:</h3>
                                לקוחות פוטנציאליים לא יכולים למצוא אותך כרגע במאגר העסקים שלנו.
                            </div>
                            
                            <p style="font-weight: bold;">אבל אפשר לתקן את זה ברגע!</p>
                            <p>שלח פרסום ל-7 נמענים חדשים והעסק יחזור לאוויר מיידית ל-30 יום נוספים.</p>
                            
                            <div style="text-align: center;">
                                <a href="${Deno.env.get('BASE44_APP_URL') || 'https://pirsumhamonim.base44.app'}/Dashboard" style="display: inline-block; background-color: #ef4444; color: white; padding: 14px 32px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 18px; margin-top: 24px; box-shadow: 0 4px 10px rgba(239, 68, 68, 0.3); transition: all 0.3s ease;">
                                    החזר את העסק לאוויר 🚀
                                </a>
                            </div>
                        `,
                        from_name: 'פרסום המונים - התראה חשובה'
                    });
                    
                    if (emailResult?.data?.success) {
                        await base44.asServiceRole.entities.Business.update(business.id, {
                            last_warning_sent_date: now.toISOString(),
                            last_warning_type: 'expired'
                        });
                        
                        sentWarnings++;
                    }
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