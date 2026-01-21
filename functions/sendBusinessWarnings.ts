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
                            <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.6; color: #334155;">
                                <h2 style="color: #0f172a; border-bottom: 4px solid #f59e0b; padding-bottom: 10px;">⏰ התראת תזכורת</h2>
                                <p>שלום,</p>
                                <p>זו תזכורת שחודש הפרסום של העסק שלך <strong>"${business.name}"</strong> מסתיים בקרוב.</p>
                                
                                <div style="background-color: #fef3c7; border: 2px solid #f59e0b; border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center;">
                                    <h3 style="color: #92400e; margin-top: 0; font-size: 24px;">נשארו רק ${daysRemaining} ימים!</h3>
                                    <p style="font-size: 18px; color: #78350f; font-weight: bold;">כדי לשמור על העסק שלך פעיל, עליך לשלוח פרסום ל-7 נמענים חדשים.</p>
                                </div>
                                
                                <div style="background: #f8fafc; border-radius: 12px; padding: 20px; border: 1px solid #e2e8f0; margin: 24px 0;">
                                    <h3 style="color: #0f172a; margin-top: 0;">❓ מה קורה אם לא אשלח פרסום?</h3>
                                    <p style="color: #475569;">אם לא תשלח פרסום ל-7 נמענים עד תום התקופה, העסק שלך יוסר מהאתר ולא יהיה גלוי ללקוחות פוטנציאליים.</p>
                                </div>
                                
                                <div style="text-align: center; margin: 32px 0;">
                                    <a href="${Deno.env.get('BASE44_APP_URL') || 'https://pirsumhamonim.base44.app'}/Dashboard" style="background: #0d9488; color: white; padding: 16px 32px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 12px rgba(13, 148, 136, 0.3);">
                                        👉 לחץ כאן לשליחת פרסום
                                    </a>
                                </div>
                                
                                <p style="color: #475569; margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
                                    תודה שאתה חלק מקהילת "פרסום המונים"!<br>
                                    <strong>צוות פרסום המונים</strong>
                                </p>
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
                            <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.6; color: #334155;">
                                <h2 style="color: #0f172a; border-bottom: 4px solid #dc2626; padding-bottom: 10px;">🚨 פרסום העסק שלך הסתיים</h2>
                                <p>שלום,</p>
                                <p>חודש הפרסום של העסק <strong>"${business.name}"</strong> הסתיים.</p>
                                
                                <div style="background-color: #fee2e2; border: 2px solid #dc2626; border-radius: 12px; padding: 24px; margin: 24px 0; text-align: center;">
                                    <h3 style="color: #991b1b; margin-top: 0; font-size: 24px;">העסק שלך אינו מופיע יותר באתר</h3>
                                    <p style="font-size: 18px; color: #7f1d1d; font-weight: bold;">לקוחות פוטנציאליים לא יכולים למצוא אותך כרגע.</p>
                                </div>
                                
                                <div style="background: #f8fafc; border-radius: 12px; padding: 24px; border: 1px solid #e2e8f0; margin: 24px 0;">
                                    <h3 style="color: #0f172a; margin-top: 0;">🔄 איך אני מחזיר את העסק לאוויר?</h3>
                                    <p style="color: #475569;">כדי להחזיר את העסק לאתר ולהמשיך לקבל חשיפה:</p>
                                    <ol style="font-size: 16px; line-height: 1.8; color: #334155; padding-right: 20px;">
                                        <li style="margin-bottom: 10px;">היכנס ללוח הבקרה שלך</li>
                                        <li style="margin-bottom: 10px;">שלח פרסום ל-7 נמענים חדשים</li>
                                        <li style="margin-bottom: 10px;">העסק יחזור להיות פעיל ל-30 יום נוספים באופן מיידי!</li>
                                    </ol>
                                </div>
                                
                                <div style="text-align: center; margin: 32px 0;">
                                    <a href="${Deno.env.get('BASE44_APP_URL') || 'https://pirsumhamonim.base44.app'}/Dashboard" style="background: #dc2626; color: white; padding: 16px 32px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 800; font-size: 18px; box-shadow: 0 4px 12px rgba(220, 38, 38, 0.3);">
                                        לחץ כאן כדי לחזור לפרסום
                                    </a>
                                </div>
                                
                                <div style="background-color: #f0fdfa; border: 1px solid #0d9488; border-radius: 12px; padding: 16px; margin: 20px 0;">
                                    <p style="font-size: 14px; color: #0f766e; margin: 0;">
                                        💡 <strong>טיפ:</strong> כדי למנוע מצב זה בעתיד, אפשר לשלוח פרסומים מוקדם יותר ולשמור נמענים נוספים לחודש הבא (הם יישמרו אוטומטית).
                                    </p>
                                </div>
                                
                                <p style="color: #475569; margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 20px;">
                                    אנחנו כאן לעזור!<br>
                                    <strong>צוות פרסום המונים</strong>
                                </p>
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