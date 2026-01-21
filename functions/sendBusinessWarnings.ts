import { createClientFromRequest } from 'npm:@base44/sdk@0.8.4';
import { differenceInDays, addDays } from 'npm:date-fns@3.6.0';

// פונקציית הטמפלייט המעוצבת
function generateEmailTemplate(content, subject, actionButton = null) {
    const brandDarkBlue = '#0f172a';
    const brandTeal = '#14b8a6';
    const backgroundColor = '#f3f4f6';

    return `
    <!DOCTYPE html>
    <html lang="he" dir="rtl">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Assistant:wght@200;300;400;600;700;800&display=swap" rel="stylesheet">
        <style>
            body { margin: 0; padding: 0; background-color: ${backgroundColor}; font-family: 'Assistant', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; }
            a { color: ${brandTeal}; text-decoration: none; font-weight: 700; }
            a:hover { text-decoration: underline; color: #0d9488; }
            .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
            .content { line-height: 1.6; color: #334155; font-family: 'Assistant', sans-serif; }
            h1, h2, h3, h4, h5, h6 { font-family: 'Assistant', sans-serif; font-weight: 800; margin-top: 0; }
            @media only screen and (max-width: 600px) {
                .container { width: 100% !important; }
                .body-padding { padding: 20px !important; }
                h1 { font-size: 24px !important; }
            }
        </style>
    </head>
    <body style="margin: 0; padding: 0; background-color: ${backgroundColor};">
        <table border="0" cellpadding="0" cellspacing="0" width="100%">
            <tr>
                <td align="center" style="padding: 40px 0;">
                    <table border="0" cellpadding="0" cellspacing="0" width="600" class="container" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                        <tr>
                            <td align="center" style="background-color: ${brandDarkBlue}; padding: 35px 0; border-bottom: 4px solid ${brandTeal};">
                                <h1 style="color: #ffffff; margin: 0; font-size: 26px; font-weight: 700; letter-spacing: 0.5px;">פרסום המונים</h1>
                                <p style="color: ${brandTeal}; margin: 5px 0 0 0; font-size: 14px; font-weight: 500;">התראות מערכת</p>
                            </td>
                        </tr>
                        <tr>
                            <td class="body-padding" style="padding: 40px; text-align: right; direction: rtl;">
                                <div class="content" style="font-size: 16px; color: #334155;">
                                    ${content}
                                    ${actionButton ? `
                                    <div style="text-align: center; margin-top: 35px; margin-bottom: 20px;">
                                        <a href="${actionButton.url}" style="background-color: ${actionButton.color || brandTeal}; color: #ffffff; padding: 14px 40px; text-decoration: none; border-radius: 12px; font-weight: 800; font-size: 18px; display: inline-block; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                                            ${actionButton.text}
                                        </a>
                                    </div>
                                    ` : ''}
                                </div>
                            </td>
                        </tr>
                        <tr>
                            <td style="background-color: #f8fafc; padding: 25px; text-align: center; border-top: 1px solid #e2e8f0;">
                                <p style="margin: 0; font-size: 14px; color: #64748b;">
                                    הודעה אוטומטית ממערכת פרסום המונים | כל הזכויות שמורות
                                </p>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>
    </body>
    </html>
    `;
}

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
                // התראה: נשארו 3 ימים או פחות
                if (daysRemaining > 0 && daysRemaining <= 3 && business.last_warning_type !== '3_days_left') {
                    const dashboardUrl = `${Deno.env.get('BASE44_APP_URL') || 'https://pirsumhamonim.base44.app'}/Dashboard`;
                    const subject = `⏰ התראה: נשארו ${daysRemaining} ימים לסיום הפרסום של "${business.name}"`;
                    
                    const content = `
                        <h2 style="color: #f59e0b; margin-top: 0;">⏰ התראת תזכורת</h2>
                        <p>שלום,</p>
                        <p>זו תזכורת שחודש הפרסום של העסק שלך <strong>"${business.name}"</strong> מסתיים בקרוב.</p>
                        
                        <div style="background-color: #fffbeb; border-right: 4px solid #f59e0b; border-radius: 4px; padding: 15px; margin: 20px 0;">
                            <h3 style="color: #92400e; margin: 0 0 5px 0; font-size: 18px;">נשארו רק ${daysRemaining} ימים!</h3>
                            <p style="color: #78350f; margin: 0;">כדי לשמור על העסק שלך פעיל, עליך לשלוח פרסום ל-7 נמענים חדשים.</p>
                        </div>
                        
                        <h3 style="color: #0d9488;">מה קורה אם לא אשלח פרסום?</h3>
                        <p>אם לא תשלח פרסום ל-7 נמענים עד תום התקופה, העסק שלך יוסר מהאתר ולא יהיה גלוי ללקוחות פוטנציאליים.</p>
                        
                        <p>תודה שאתה חלק מקהילת "פרסום המונים"!</p>
                        <p>בהצלחה,<br>צוות פרסום המונים</p>
                    `;

                    await base44.asServiceRole.integrations.Core.SendEmail({
                        to: business.created_by,
                        subject: subject,
                        body: generateEmailTemplate(content, subject, { 
                            text: 'שלח פרסום עכשיו', 
                            url: dashboardUrl,
                            color: '#d97706' // כפתור כתום
                        }),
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
                    const dashboardUrl = `${Deno.env.get('BASE44_APP_URL') || 'https://pirsumhamonim.base44.app'}/Dashboard`;
                    const subject = `🚨 דחוף: פרסום העסק "${business.name}" הסתיים`;

                    const content = `
                        <h2 style="color: #dc2626; margin-top: 0;">🚨 פרסום העסק שלך הסתיים</h2>
                        <p>שלום,</p>
                        <p>חודש הפרסום של העסק <strong>"${business.name}"</strong> הסתיים.</p>
                        
                        <div style="background-color: #fef2f2; border-right: 4px solid #dc2626; border-radius: 4px; padding: 15px; margin: 20px 0;">
                            <h3 style="color: #991b1b; margin: 0 0 5px 0; font-size: 18px;">העסק הוסר מהאתר</h3>
                            <p style="color: #7f1d1d; margin: 0;">לקוחות פוטנציאליים לא יכולים למצוא אותך כרגע.</p>
                        </div>
                        
                        <h3 style="color: #0d9488;">איך אני מחזיר את העסק לאוויר?</h3>
                        <p>כדי להחזיר את העסק לאתר ולהמשיך לקבל חשיפה:</p>
                        <ol style="font-size: 16px; line-height: 2; color: #475569;">
                            <li>היכנס ללוח הבקרה שלך</li>
                            <li>שלח פרסום ל-7 נמענים חדשים</li>
                            <li>העסק יחזור להיות פעיל ל-30 יום נוספים</li>
                        </ol>
                        
                        <p style="font-size: 14px; color: #64748b; background-color: #f1f5f9; padding: 10px; border-radius: 8px;">💡 <strong>טיפ:</strong> כדי למנע מצב זה בעתיד, אפשר לשלוח פרסומים מוקדם יותר ולשמור נמענים נוספים לחודש הבא.</p>
                        
                        <p>אנחנו כאן לעזור!<br>צוות פרסום המונים</p>
                    `;

                    await base44.asServiceRole.integrations.Core.SendEmail({
                        to: business.created_by,
                        subject: subject,
                        body: generateEmailTemplate(content, subject, { 
                            text: 'חזור לפרסום עכשיו!', 
                            url: dashboardUrl,
                            color: '#dc2626' // כפתור אדום
                        }),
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