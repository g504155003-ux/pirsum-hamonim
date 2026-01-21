import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { differenceInDays, addDays } from 'npm:date-fns@3.6.0';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        const dashboardUrl = Deno.env.get('BASE44_APP_URL') ? `${Deno.env.get('BASE44_APP_URL')}/Dashboard` : 'https://pirsumhamonim.base44.app/Dashboard';
        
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
                // --- תרחיש 1: התראה לפני סיום (3 ימים) ---
                if (daysRemaining > 0 && daysRemaining <= 3 && business.last_warning_type !== '3_days_left') {
                    
                    const htmlContent = `
                        <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.6;">
                            <h2 style="color: #d97706; margin-top: 0;">⏳ החודש עומד להסתיים...</h2>
                            <p>שלום, זו תזכורת שחודש הפרסום של העסק <strong>"${business.name}"</strong> מסתיים בקרוב.</p>
                            
                            <div style="background-color: #fffbeb; border: 1px solid #fcd34d; border-radius: 12px; padding: 20px; margin: 25px 0;">
                                <strong style="color: #92400e; display: block; font-size: 18px; margin-bottom: 8px;">נשארו ${daysRemaining} ימים בלבד!</strong>
                                <span style="color: #b45309;">כדי לשמור על העסק פעיל ברצף, יש לשלוח פרסום ל-7 נמענים חדשים בימים הקרובים.</span>
                            </div>
                            
                            <p>אל תחכה לרגע האחרון – הבטח את מקומך לחודש נוסף.</p>
                            
                            <div style="text-align: center; margin-top: 35px; margin-bottom: 20px;">
                                <a href="${dashboardUrl}" style="background-color: #d97706; color: #ffffff; padding: 14px 32px; text-decoration: none; border-radius: 12px; font-weight: 800; font-size: 16px; display: inline-block; box-shadow: 0 4px 6px -1px rgba(217, 119, 6, 0.2);">
                                    שלח פרסום לחידוש המנוי
                                </a>
                            </div>
                        </div>
                    `;

                    await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                        to: business.created_by,
                        subject: `⏰ תזכורת: נשארו ${daysRemaining} ימים לפרסום של "${business.name}"`,
                        html: htmlContent,
                        from_name: 'פרסום המונים'
                    });
                    
                    await base44.asServiceRole.entities.Business.update(business.id, {
                        last_warning_sent_date: now.toISOString(),
                        last_warning_type: '3_days_left'
                    });
                    
                    sentWarnings++;
                }
                
                // --- תרחיש 2: פג תוקף (0 ימים ומטה) ---
                if (daysRemaining <= 0 && business.last_warning_type !== 'expired') {
                    
                    const htmlContent = `
                        <div dir="rtl" style="font-family: 'Assistant', sans-serif; text-align: right; line-height: 1.6;">
                            <h2 style="color: #dc2626; margin-top: 0;">🛑 הפרסום נעצר</h2>
                            <p>שלום, תקופת הפרסום של העסק <strong>"${business.name}"</strong> הסתיימה.</p>
                            
                            <div style="background-color: #fef2f2; border: 1px solid #fca5a5; border-radius: 12px; padding: 20px; margin: 25px 0;">
                                <strong style="color: #991b1b; display: block; font-size: 18px; margin-bottom: 8px;">העסק הוסר מהאתר</strong>
                                <span style="color: #7f1d1d;">העסק שלך אינו גלוי יותר ללקוחות פוטנציאליים החל מרגע זה.</span>
                            </div>
                            
                            <p style="font-weight: 800; color: #0f172a;">איך מחזירים את העסק לאוויר?</p>
                            <ul style="padding-right: 20px; color: #334155;">
                                <li>כנס ללוח הבקרה</li>
                                <li>שלח פרסום ל-7 נמענים חדשים</li>
                                <li>העסק יחזור להיות פעיל אוטומטית ל-30 יום נוספים</li>
                            </ul>
                            
                            <div style="text-align: center; margin-top: 35px; margin-bottom: 20px;">
                                <a href="${dashboardUrl}" style="background-color: #dc2626; color: #ffffff; padding: 14px 32px; text-decoration: none; border-radius: 12px; font-weight: 800; font-size: 16px; display: inline-block; box-shadow: 0 4px 6px -1px rgba(220, 38, 38, 0.2);">
                                    חדש את הפרסום עכשיו
                                </a>
                            </div>
                        </div>
                    `;

                    await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                        to: business.created_by,
                        subject: `🚨 דחוף: הפרסום של "${business.name}" הסתיים`,
                        html: htmlContent,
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