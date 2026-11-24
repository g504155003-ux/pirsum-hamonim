import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { differenceInDays, addDays } from 'npm:date-fns@3.6.0';
import { isSendRestrictedToday } from '../../shared/sendRestrictions.ts';
import { h1, p, notice, button } from '../../shared/mchadashEmail.ts';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        
        // בדיקה מרכזית של ימי איסור שליחה (ימי שבוע קבועים, תאריכים חד-פעמיים, חגים חוזרים)
        if (await isSendRestrictedToday(base44)) {
            return Response.json({ 
                success: true, 
                message: 'לא נשלחו התראות - יום איסור שליחה',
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
                        html: [
                            h1(`תזכורת: נשארו ${daysRemaining} ימים בלבד!`),
                            p(`שלום,<br>חודש הפרסום של <strong>"${business.name}"</strong> עומד להסתיים בקרוב.`),
                            notice(`העסק שלך צבר <strong>${business.view_count || 0}</strong> צפיות החודש — חבל לאבד את הנוכחות!`, 'סיכום החודש:', 'yellow'),
                            p('<strong>יש לך 2 דרכים להמשיך:</strong>'),
                            notice('שלח את כרטיס הביקור של העסק לחברים ומכרים — כל שליחה מקדמת את העסק בדירוג למשך חודש.', 'אפשרות 1 — שליחת מיילים לחברים (חינם)', 'green'),
                            notice('שלם ותיהנה מחשיפה מלאה ללא צורך בשליחת מיילים — מתאים לעסקים שרוצים נוכחות קבועה.', `אפשרות 2 — מסלול פרמיום (מ-${Math.round(premiumPrice * 0.83)} ₪/חודש בתשלום שנתי)`, 'blue'),
                            button('https://pirsum-hamonim.com/Dashboard', 'לבחירת אפשרות המשך ←'),
                        ].join(''),
                        from_name: 'מ׳חדש - התראה אוטומטית'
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
                        html: [
                            h1(`הפרסום של "${business.name}" הסתיים`),
                            p('שלום,<br>לצערנו, תקופת הפרסום של העסק שלך פגה — ולקוחות פוטנציאליים לא יכולים למצוא אותך כרגע.'),
                            notice('העסק אינו מוצג כעת במאגר ובתוצאות החיפוש שלנו.', 'מה זה אומר?', 'red'),
                            p('<strong>2 דרכים לחזור לאוויר:</strong>'),
                            notice('שלח את כרטיס הביקור של העסק לחברים ומכרים — כל שליחה מקדמת את העסק בדירוג למשך חודש.', 'אפשרות 1 — שליחת מיילים לחברים (חינם)', 'green'),
                            notice('שלם ותיהנה מחשיפה מלאה ורציפה ללא הגבלה — ללא שליחת מיילים. אפשרות נוחה לעסקים פעילים.', `אפשרות 2 — מסלול פרימיום (מ-${Math.round(premiumPrice * 0.83)} ₪/חודש בתשלום שנתי)`, 'blue'),
                            button('https://pirsum-hamonim.com/Dashboard', 'החזר את העסק לאוויר עכשיו ←'),
                        ].join(''),
                        from_name: 'מ׳חדש - התראה חשובה'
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