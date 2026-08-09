import { createClientFromRequest } from 'npm:@base44/sdk@0.8.41';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];

        // בדוק אם היום הוא יום איסור שליחה (שישי/שבת/חג/ערב חג)
        const restrictedDates = await base44.asServiceRole.entities.RestrictedDate.list();
        const isRestricted = restrictedDates.some(rd => rd.date === todayStr);
        if (isRestricted) {
            return Response.json({
                success: true,
                message: 'לא נשלחו סיכומים חודשיים - יום שישי/שבת/חג/ערב חג',
                sentCount: 0,
                initializedCount: 0
            });
        }

        const DAY_MS = 24 * 60 * 60 * 1000;

        // טען את כל העסקים הפעילים
        const businesses = await base44.asServiceRole.entities.Business.filter({ is_active: true });

        // טען דפי נחיתה פעילים (לבדיקת קיום דף נחיתה פרטי)
        const landingPages = await base44.asServiceRole.entities.LandingPage.filter({ is_active: true });
        const landingBusinessIds = new Set(landingPages.map(lp => lp.business_id));

        // טען המלצות מאושרות וספור לפי עסק
        const recommendations = await base44.asServiceRole.entities.Recommendation.filter({ admin_approved: true }, undefined, 5000);
        const recCountByBusiness: Record<string, number> = {};
        for (const r of recommendations) {
            if (r.business_id) {
                recCountByBusiness[r.business_id] = (recCountByBusiness[r.business_id] || 0) + 1;
            }
        }

        const APP_URL = Deno.env.get('BASE44_APP_URL') || 'https://pirsumhamonim.base44.app';
        const dashboardUrl = `${APP_URL}/Dashboard`;

        const initUpdates: Array<{ id: string; monthly_summary_month_index: number; monthly_views_baseline: number }> = [];
        const sendBusinesses: Array<typeof businesses[number]> = [];

        for (const business of businesses) {
            // דלג על טיוטות
            if (business.is_draft) continue;

            // כיבוי התראות — מתג ראשי או מתג ניהול עסק
            if (business.notif_master_enabled === false || business.notif_business_management === false) continue;

            const ownerEmail = business.owner_email || business.created_by;
            if (!ownerEmail) continue;

            // חשב אינדקס חודש מתחילת הפרסום (כל 30 ימים = חודש)
            const startDate = new Date(business.created_date);
            const daysSinceStart = Math.floor((now.getTime() - startDate.getTime()) / DAY_MS);
            const monthIndex = Math.floor(daysSinceStart / 30);

            const storedIndex = business.monthly_summary_month_index ?? null;

            // אתחול — מיישר למחזור החודשי האישי של העסק (ללא שליחה באתחול)
            // עסק קיים בן חודשיים ושבוע: monthIndex=2, נאתחל ל-2 ונשלח רק בחודש הבא (monthIndex=3).
            // עסק חדש בן יומיים: monthIndex=0, נאתחל ל-0 ונשלח ביום ה-30 (monthIndex=1).
            if (storedIndex === null) {
                initUpdates.push({
                    id: business.id,
                    monthly_summary_month_index: monthIndex,
                    monthly_views_baseline: business.view_count || 0
                });
                continue;
            }

            // שלח רק כשעברנו לחודש הבא
            if (monthIndex > storedIndex) {
                sendBusinesses.push(business);
            }
        }

        // בצע אתחול בכמות אחת (bulkUpdate) כדי למנוע rate limit
        if (initUpdates.length > 0) {
            try {
                await base44.asServiceRole.entities.Business.bulkUpdate(initUpdates);
            } catch (e) {
                console.error('bulkUpdate init failed:', e);
            }
        }

        let sentCount = 0;
        const sentUpdates: Array<{ id: string; monthly_summary_month_index: number; monthly_views_baseline: number }> = [];
        const logRecords: Array<{ business_id: string; business_name: string; to_email: string; subject: string; email_type: string; from_name: string; resend_email_id: string; sent_at: string; description: string }> = [];

        for (const business of sendBusinesses) {
            const ownerEmail = business.owner_email || business.created_by;
            const startDate = new Date(business.created_date);
            const daysSinceStart = Math.floor((now.getTime() - startDate.getTime()) / DAY_MS);
            const monthIndex = Math.floor(daysSinceStart / 30);

            const currentViews = business.view_count || 0;
            const baseline = business.monthly_views_baseline || 0;
            const monthlyViews = Math.max(0, currentViews - baseline);
            const totalViews = currentViews;
            const recCount = recCountByBusiness[business.id] || 0;
            const hasLanding = landingBusinessIds.has(business.id);

            const html = buildSummaryHtml({
                businessName: business.name,
                monthlyViews,
                totalViews,
                recCount,
                hasLanding,
                dashboardUrl
            });

            const subject = `📊 סיכום חודשי: הביצועים של "${business.name}" בפרסום המונים`;

            try {
                const emailResult = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                    to: ownerEmail,
                    subject,
                    html,
                    from_name: 'פרסום המונים - סיכום חודשי'
                });

                if (emailResult?.data?.success) {
                    sentUpdates.push({
                        id: business.id,
                        monthly_summary_month_index: monthIndex,
                        monthly_views_baseline: currentViews
                    });
                    logRecords.push({
                        business_id: business.id,
                        business_name: business.name,
                        to_email: ownerEmail,
                        subject,
                        email_type: 'monthly_summary',
                        from_name: 'פרסום המונים - סיכום חודשי',
                        resend_email_id: emailResult?.data?.messageId || '',
                        sent_at: now.toISOString(),
                        description: `סיכום חודשי - חודש ${monthIndex} (צפיות חודש: ${monthlyViews}, צפיות מצטבר: ${totalViews}, המלצות: ${recCount})`
                    });
                    sentCount++;
                }
            } catch (error) {
                console.error(`Failed to send monthly summary for business ${business.id}:`, error);
            }

            // השהייה קצרה בין שליחות כדי למנוע rate limit
            await new Promise(r => setTimeout(r, 300));
        }

        // עדכן עסקים שנשלחו אליהם בכמות אחת
        if (sentUpdates.length > 0) {
            try {
                await base44.asServiceRole.entities.Business.bulkUpdate(sentUpdates);
            } catch (e) {
                console.error('bulkUpdate sent failed:', e);
            }
        }

        // לוג ב-AdminEmail בכמות אחת
        if (logRecords.length > 0) {
            try {
                await base44.asServiceRole.entities.AdminEmail.bulkCreate(logRecords);
            } catch (e) {
                console.error('bulkCreate logs failed:', e);
            }
        }

        return Response.json({
            success: true,
            message: `נשלחו ${sentCount} מיילי סיכום חודשי, אותחלו ${initUpdates.length} עסקים`,
            sentCount,
            initializedCount: initUpdates.length,
            date: todayStr
        });

    } catch (error) {
        return Response.json({ success: false, error: error.message }, { status: 500 });
    }
});

interface SummaryArgs {
    businessName: string;
    monthlyViews: number;
    totalViews: number;
    recCount: number;
    hasLanding: boolean;
    dashboardUrl: string;
}

function buildSummaryHtml({ businessName, monthlyViews, totalViews, recCount, hasLanding, dashboardUrl }: SummaryArgs): string {
    const landingBadge = hasLanding
        ? `<span style="display:inline-block; background:#dcfce7; color:#15803d; padding:6px 14px; border-radius:50px; font-weight:700; font-size:14px;">✅ קיים דף נחיתה פרטי</span>`
        : `<span style="display:inline-block; background:#fef3c7; color:#b45309; padding:6px 14px; border-radius:50px; font-weight:700; font-size:14px;">⚠️ עדיין ללא דף נחיתה פרטי</span>`;

    return `
        <h1 style="color:#0f172a; font-size:26px; font-weight:800; margin:0 0 8px 0;">📊 סיכום חודשי — ${businessName}</h1>
        <p style="font-size:15px; color:#64748b; margin:0 0 24px 0;">הנה סיכום הביצועים של העסק שלך בפרסום המונים בחודש האחרון.</p>

        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px; margin:0 0 24px 0;">
            <h2 style="color:#0f172a; font-size:18px; font-weight:700; margin:0 0 16px 0;">📈 נתוני ביצועים</h2>
            <table style="width:100%; border-collapse:collapse; font-size:15px;">
                <tr>
                    <td style="padding:10px 0; border-bottom:1px solid #e2e8f0; color:#475569;">צפיות בחודש האחרון</td>
                    <td style="padding:10px 0; border-bottom:1px solid #e2e8f0; text-align:left; font-weight:800; color:#0f172a; font-size:18px;">${monthlyViews.toLocaleString()}</td>
                </tr>
                <tr>
                    <td style="padding:10px 0; border-bottom:1px solid #e2e8f0; color:#475569;">צפיות מצטברות מתחילת הפרסום</td>
                    <td style="padding:10px 0; border-bottom:1px solid #e2e8f0; text-align:left; font-weight:800; color:#0f172a; font-size:18px;">${totalViews.toLocaleString()}</td>
                </tr>
                <tr>
                    <td style="padding:10px 0; border-bottom:1px solid #e2e8f0; color:#475569;">המלצות שהתקבלו</td>
                    <td style="padding:10px 0; border-bottom:1px solid #e2e8f0; text-align:left; font-weight:800; color:#0f172a; font-size:18px;">${recCount.toLocaleString()}</td>
                </tr>
                <tr>
                    <td style="padding:10px 0; color:#475569;">דף נחיתה פרטי</td>
                    <td style="padding:10px 0; text-align:left;">${landingBadge}</td>
                </tr>
            </table>
        </div>

        <h2 style="color:#0f172a; font-size:18px; font-weight:700; margin:0 0 14px 0;">🚀 כיצד לקדם את העסק עוד יותר?</h2>

        <div style="background:#f0fdf4; border:1px solid #86efac; border-radius:10px; padding:16px; margin-bottom:12px;">
            <h3 style="color:#15803d; margin:0 0 6px 0; font-size:16px;">⭐ קבל המלצות מלקוחות מרוצים</h3>
            <p style="margin:0; font-size:14px; color:#166534; line-height:1.5;">ככל שתצבר יותר המלצות, העסק יופיע גבוה יותר בתוצאות החיפוש. בקש מלקוחות מרוצים להוסיף המלצה דרך דף העסק.</p>
        </div>

        <div style="background:#eff6ff; border:1px solid #93c5fd; border-radius:10px; padding:16px; margin-bottom:12px;">
            <h3 style="color:#1d4ed8; margin:0 0 6px 0; font-size:16px;">✉️ שליחת מיילים פרסומיים / קבלת המלצה</h3>
            <p style="margin:0; font-size:14px; color:#1e40af; line-height:1.5;">שלח את כרטיס העסק לחברים ומכרים או בקש מהם המלצה — כל שליחה מקדמת את העסק בדירוג ומרחיבה את חשיפתו.</p>
        </div>

        <div style="background:#faf5ff; border:1px solid #c4b5fd; border-radius:10px; padding:16px; margin-bottom:24px;">
            <h3 style="color:#6d28d9; margin:0 0 6px 0; font-size:16px;">📄 הוספת דף נחיתה אישי</h3>
            <p style="margin:0; font-size:14px; color:#5b21b6; line-height:1.5;">דף נחיתה אישי מאפשר לך להציג את העסק בעיצוב ייחודי ומותאם. ניתן להשתמש בו כדף העסק הראשי או כדף נוסף למבצעים וקמפיינים.</p>
        </div>

        <div style="text-align:center;">
            <a href="${dashboardUrl}"
               style="display:inline-block; background:#0d9488; color:white; padding:16px 40px; border-radius:50px; text-decoration:none; font-weight:700; font-size:17px; box-shadow:0 4px 12px rgba(13,148,136,0.3);">
                לניהול העסק באתר ←
            </a>
        </div>
    `;
}