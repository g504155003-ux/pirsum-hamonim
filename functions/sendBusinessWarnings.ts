import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { differenceInDays, addDays } from 'npm:date-fns@3.6.0';

// --- תבנית עיצוב למיילים מערכתיים ---
const generateSystemEmail = (title, mainContent, actionButton) => {
    // צבעי המותג
    const brandDarkBlue = '#0f172a';
    const brandTeal = '#14b8a6';
    const bgGray = '#f3f4f6';

    return `
    <!DOCTYPE html>
    <html lang="he" dir="rtl">
    <head>
        <meta charset="UTF-8">
        <title>${title}</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: ${bgGray}; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
        <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
                <td align="center" style="padding: 40px 0;">
                    <table border="0" cellpadding="0" cellspacing="0" width="600" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                        
                        <tr>
                            <td align="center" style="background-color: ${brandDarkBlue}; padding: 30px 0; border-bottom: 4px solid ${brandTeal};">
                                <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 700;">פרסום המונים</h1>
                                <p style="color: ${brandTeal}; margin: 5px 0 0 0; font-size: 14px;">התראות מערכת</p>
                            </td>
                        </tr>

                        <tr>
                            <td style="padding: 40px; text-align: right; direction: rtl; color: #334155; line-height: 1.6;">
                                ${mainContent}
                                
                                ${actionButton ? `
                                <div style="text-align: center; margin-top: 35px; margin-bottom: 20px;">
                                    <a href="${actionButton.url}" style="background-color: ${actionButton.color || brandTeal}; color: #ffffff; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px; display: inline-block;">
                                        ${actionButton.text}
                                    </a>
                                </div>
                                ` : ''}
                            </td>
                        </tr>

                        <tr>
                            <td style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
                                <p style="margin: 0;">הודעה אוטומטית ממערכת פרסום המונים</p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    `;
};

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
                        <h2 style="color: #d97706; margin-top: 0;">⏳ החודש עומד להסתיים...</h2>
                        <p>שלום, זו תזכורת שחודש הפרסום של העסק <strong>"${business.name}"</strong> מסתיים בקרוב.</p>
                        
                        <div style="background-color: #fffbeb; border: 1px solid #fcd34d; border-radius: 8px; padding: 20px; margin: 25px 0;">
                            <strong style="color: #92400e; display: block; font-size: 18px; margin-bottom: 8px;">נשארו ${daysRemaining} ימים בלבד!</strong>
                            <span style="color: #b45309;">כדי לשמור על העסק פעיל ברצף, יש לשלוח פרסום ל-7 נמענים חדשים בימים הקרובים.</span>
                        </div>
                        
                        <p>אל תחכה לרגע האחרון – הבטח את מקומך לחודש נוסף.</p>
                    `;

                    const finalHtml = generateSystemEmail(
                        `התראה: נשארו ${daysRemaining} ימים`,
                        htmlContent,
                        { text: 'שלח פרסום לחידוש המנוי', url: dashboardUrl, color: '#d97706' } // כפתור כתום
                    );

                    await base44.asServiceRole.integrations.Core.SendEmail({
                        to: business.created_by,
                        subject: `⏰ תזכורת: נשארו ${daysRemaining} ימים לפרסום של "${business.name}"`,
                        body: finalHtml,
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
                        <h2 style="color: #dc2626; margin-top: 0;">🛑 הפרסום נעצר</h2>
                        <p>שלום, תקופת הפרסום של העסק <strong>"${business.name}"</strong> הסתיימה.</p>
                        
                        <div style="background-color: #fef2f2; border: 1px solid #fca5a5; border-radius: 8px; padding: 20px; margin: 25px 0;">
                            <strong style="color: #991b1b; display: block; font-size: 18px; margin-bottom: 8px;">העסק הוסר מהאתר</strong>
                            <span style="color: #7f1d1d;">העסק שלך אינו גלוי יותר ללקוחות פוטנציאליים החל מרגע זה.</span>
                        </div>
                        
                        <p style="font-weight: bold;">איך מחזירים את העסק לאוויר?</p>
                        <ul style="padding-right: 20px; color: #475569;">
                            <li>כנס ללוח הבקרה</li>
                            <li>שלח פרסום ל-7 נמענים חדשים</li>
                            <li>העסק יחזור להיות פעיל אוטומטית ל-30 יום נוספים</li>
                        </ul>
                    `;

                    const finalHtml = generateSystemEmail(
                        `הפרסום הסתיים: ${business.name}`,
                        htmlContent,
                        { text: 'חדש את הפרסום עכשיו', url: dashboardUrl, color: '#dc2626' } // כפתור אדום
                    );

                    await base44.asServiceRole.integrations.Core.SendEmail({
                        to: business.created_by,
                        subject: `🚨 דחוף: הפרסום של "${business.name}" הסתיים`,
                        body: finalHtml,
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