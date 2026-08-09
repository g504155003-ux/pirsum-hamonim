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
        
        // טען את מחיר הפרימיום
        const priceSettings = await base44.asServiceRole.entities.SystemSetting.filter({ key: 'premium_monthly_price' });
        const premiumPrice = priceSettings?.[0]?.value ? parseInt(priceSettings[0].value) : 29;

        // טען את כל העסקים הפעילים
        const businesses = await base44.asServiceRole.entities.Business.filter({ is_active: true });
        let sentWarnings = 0;
        
        for (const business of businesses) {
            // כיבוי התראות — אם בעל העסק כיבה מיילי ניהול או את המתג הראשי, דלג
            if (business.notif_master_enabled === false || business.notif_business_management === false) continue;

            // חישוב תאריך סיום תקופת הפרסום — מקור האמת הוא publishing_end_date
            let monthEnd = null;
            if (business.publishing_end_date) {
                monthEnd = new Date(business.publishing_end_date);
            } else if (business.payment_plan === 'premium' && business.payment_status === 'paid' && business.payment_date && business.payment_months) {
                // מורשת: עסק פרמיום ששילם
                monthEnd = new Date(business.payment_date);
                monthEnd.setMonth(monthEnd.getMonth() + parseInt(business.payment_months));
            } else if (business.current_month_start_date) {
                // מורשת: עסק קהילתי
                const monthStart = new Date(business.current_month_start_date);
                const historyFromStart = (business.recipients_history || []).filter(r => {
                    if (!r.sent_date) return false;
                    return new Date(r.sent_date) >= monthStart;
                });
                const monthsEarned = Math.floor(historyFromStart.length / 7);
                monthEnd = addDays(monthStart, (monthsEarned * 30) + 1);
            } else {
                // אין נתון — דלג
                continue;
            }
            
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
                        to: business.owner_email || business.created_by,
                        subject: `⏰ התראה: נשארו ${daysRemaining} ימים לסיום הפרסום של "${business.name}"`,
                        html: `
                            <div style="direction: rtl; font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
                                <h1 style="color: #f59e0b; font-size: 26px; font-weight: 800; margin: 0 0 16px 0;">⏰ תזכורת: נשארו ${daysRemaining} ימים בלבד!</h1>
                                <p style="font-size: 16px;">שלום,<br>חודש הפרסום של <strong>"${business.name}"</strong> עומד להסתיים בקרוב.</p>

                                <div style="background: #fffbeb; border-right: 4px solid #f59e0b; border-radius: 8px; padding: 16px; margin: 20px 0;">
                                    <strong>📊 סיכום החודש:</strong> העסק שלך צבר <strong>${business.view_count || 0}</strong> צפיות החודש — חבל לאבד את הנוכחות!
                                </div>

                                <p style="font-size: 16px; font-weight: 700; margin: 24px 0 12px;">יש לך 2 דרכים להמשיך:</p>

                                <div style="background: #f0fdf4; border: 1px solid #86efac; border-radius: 10px; padding: 18px; margin-bottom: 14px;">
                                    <h3 style="color: #15803d; margin: 0 0 8px;">✉️ אפשרות 1 — שליחת מיילים לחברים (חינם)</h3>
                                    <p style="margin: 0; font-size: 14px; color: #166534;">שלח את כרטיס הביקור של העסק לחברים ומכרים — כל שליחה מקדמת את העסק בדירוג למשך חודש.</p>
                                </div>

                                <div style="background: #faf5ff; border: 1px solid #c4b5fd; border-radius: 10px; padding: 18px; margin-bottom: 24px;">
                                    <h3 style="color: #6d28d9; margin: 0 0 8px;">💳 אפשרות 2 — מסלול פרמיום (מש ${Math.round(premiumPrice * 0.83)} ₪/חודש בתשלום שנתי)</h3>
                                    <p style="margin: 0; font-size: 14px; color: #5b21b6;">שלם ותיהנה מחשיפה מלאה ללא צורך בשליחת מיילים — מתאים לעסקים שרוצים נוכחות קבועה.</p>

                                <div style="text-align: center;">
                                    <a href="${Deno.env.get('BASE44_APP_URL') || 'https://pirsumhamonim.base44.app'}/Dashboard"
                                       style="display: inline-block; background: #f59e0b; color: white; padding: 14px 36px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 17px; box-shadow: 0 4px 10px rgba(245,158,11,0.3);">
                                        לבחירת אפשרות המשך ←
                                    </a>
                                </div>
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
                
                // כיבוי עסק שפג תוקפו — כולל היום שבו תוקפו פג (daysRemaining === 0)
                if (daysRemaining <= 0 && business.is_active) {
                    await base44.asServiceRole.entities.Business.update(business.id, { is_active: false });
                }

                // התראה: העסק פג תוקפו (כולל היום שבו תוקף הפרסום פג)
                if (daysRemaining <= 0 && business.last_warning_type !== 'expired') {
                    const emailResult = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                        to: business.owner_email || business.created_by,
                        subject: `🚨 דחוף: פרסום העסק "${business.name}" הסתיים`,
                        html: `
                            <div style="direction: rtl; font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
                                <h1 style="color: #ef4444; font-size: 26px; font-weight: 800; margin: 0 0 16px 0;">🛑 הפרסום של "${business.name}" הסתיים</h1>
                                <p style="font-size: 16px;">שלום,<br>לצערנו, תקופת הפרסום של העסק שלך פגה — ולקוחות פוטנציאליים לא יכולים למצוא אותך כרגע.</p>

                                <div style="background: #fef2f2; border-right: 4px solid #ef4444; border-radius: 8px; padding: 16px; margin: 20px 0; color: #991b1b;">
                                    <strong>⚠️ מה זה אומר?</strong> העסק אינו מוצג כעת במאגר ובתוצאות החיפוש שלנו.
                                </div>

                                <p style="font-size: 16px; font-weight: 700; margin: 24px 0 12px;">הטמינה בפני — 2 דרכים לחזור לאוויר:</p>

                                <div style="background: #f0fdf4; border: 1px solid #86efac; border-radius: 10px; padding: 18px; margin-bottom: 14px;">
                                    <h3 style="color: #15803d; margin: 0 0 8px;">✉️ אפשרות 1 — שליחת מיילים לחברים (חינם)</h3>
                                    <p style="margin: 0; font-size: 14px; color: #166534;">שלח את כרטיס הביקור של העסק לחברים ומכרים — כל שליחה מקדמת את העסק בדירוג למשך חודש.</p>
                                </div>

                                <div style="background: #faf5ff; border: 1px solid #c4b5fd; border-radius: 10px; padding: 18px; margin-bottom: 24px;">
                                    <h3 style="color: #6d28d9; margin: 0 0 8px;">💳 אפשרות 2 — מסלול פרימיום (מש ${Math.round(premiumPrice * 0.83)} ₪/חודש בתשלום שנתי)</h3>
                                    <p style="margin: 0; font-size: 14px; color: #5b21b6;">שלם ותיהנה מחשיפה מלאה ורציפה ללא הגבלה — ללא שליחת מיילים. אפשרות נוחה לעסקים פעילים.</p>

                                <div style="text-align: center;">
                                    <a href="${Deno.env.get('BASE44_APP_URL') || 'https://pirsumhamonim.base44.app'}/Dashboard"
                                       style="display: inline-block; background: #ef4444; color: white; padding: 14px 36px; border-radius: 50px; text-decoration: none; font-weight: 700; font-size: 17px; box-shadow: 0 4px 10px rgba(239,68,68,0.3);">
                                        החזר את העסק לאוויר עכשיו ←
                                    </a>
                                </div>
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