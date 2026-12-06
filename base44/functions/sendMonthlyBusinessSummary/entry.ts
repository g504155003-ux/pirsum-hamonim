import { createClientFromRequest } from 'npm:@base44/sdk@0.8.41';
import { isSendRestrictedToday } from '../../shared/sendRestrictions.ts';
import { isAdminOrService } from '../../shared/authGuards.ts';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const now = new Date();

        // מייל לדוגמא: שולח מייל סיכום עם נתוני דוגמה לכתובת אחת בלבד (מנהל/מערכת בלבד), בלי לגעת בעסקים
        const body = await req.clone().json().catch(() => ({}));
        if (body?.sample_to) {
            if (!(await isAdminOrService(base44))) return Response.json({ error: 'Unauthorized' }, { status: 403 });
            const sampleHtml = buildSummaryHtml({
                businessName: 'העסק לדוגמה',
                businessId: String(body.sample_business_id || 'SAMPLE_BUSINESS_ID'),
                monthlyViews: 1234, totalViews: 9876, recCount: 5, hasLanding: false,
                dashboardUrl: 'https://pirsum-hamonim.com/Dashboard'
            });
            const sent = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                to: String(body.sample_to),
                subject: '[דוגמה] 📊 סיכום חודשי: הביצועים של "העסק לדוגמה" בפרסום המונים',
                html: sampleHtml,
                from_name: 'פרסום המונים - סיכום חודשי'
            });
            return Response.json({ success: true, sample: true, result: sent?.data ?? null });
        }

        const todayStr = now.toISOString().split('T')[0];

        // בדיקה מרכזית של ימי איסור שליחה (ימי שבוע קבועים, תאריכים חד-פעמיים, חגים חוזרים)
        if (await isSendRestrictedToday(base44)) {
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

        // דומיין פרטי קבוע — לא מסתמכים על BASE44_APP_URL שהכיל כתובת preview פנימית (app.base44.com)
        const APP_URL = 'https://pirsum-hamonim.com';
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

            // אתחול — מיישר למחזור החודשי האישי של העסק
            // עסקים שכבר עברו חודש מלא (monthIndex >= 1) מאותחלים ל-monthIndex-1, כך שיקבלו
            // סיכום בהרצה הבאה לחודש שזה עתה השלימו (לא מדלגים עליו).
            // עסק חדש (monthIndex = 0) מאותחל ל-0 ויקבל סיכום רק בסיום החודש הראשון (monthIndex=1).
            if (storedIndex === null) {
                initUpdates.push({
                    id: business.id,
                    monthly_summary_month_index: Math.max(0, monthIndex - 1),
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
                businessId: business.id,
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
                    // עדכון מיידי של storedIndex לאחר שליחה מוצלחת — מונע שליחה כפולה במקרה של timeout/הפסקה אמצע
                    await base44.asServiceRole.entities.Business.update(business.id, {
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
    businessId: string;
    monthlyViews: number;
    totalViews: number;
    recCount: number;
    hasLanding: boolean;
    dashboardUrl: string;
}

function buildSummaryHtml({ businessName, businessId, monthlyViews, totalViews, recCount, hasLanding, dashboardUrl }: SummaryArgs): string {
    const esc = (v: string) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
    businessName = esc(businessName);
    const areaUrl = (path: string) => `https://pirsum-hamonim.com/my-business/${encodeURIComponent(businessId)}/${path}`;
    const btn = (href: string, label: string, color: string) =>
        `<div style="text-align:center; margin-top:14px;"><a href="${href}" style="display:inline-block; background:${color}; color:#ffffff; padding:12px 28px; border-radius:50px; text-decoration:none; font-weight:700; font-size:15px;">${label}</a></div>`;
    const videoGuideUrl = 'https://pirsum-hamonim.com/VideoGuide';
    // תמונת הפתיחה של סרטון ההדרכה — זהה לכרטיס הוידאו במייל האוטומטי שאחרי אישור עסק חדש
    const GUIDE_VIDEO_POSTER_URL = 'https://media.base44.com/images/public/68bc9c6dd094981d49282e0d/f73415a93_Screenshot2026-09-15021042.png';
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

        <div style="background:#fff1f2; border:1px solid #fda4af; border-radius:10px; padding:16px; margin-bottom:12px;">
            <h3 style="color:#be123c; margin:0 0 6px 0; font-size:16px;">🎁 הוספת מבצע — הדרך המהירה לתפוס את העין</h3>
            <p style="margin:0 0 10px 0; font-size:14px; color:#9f1239; line-height:1.5;">צרכנים אוהבים מבצעים. מילה אחת טובה על מחיר, מתנה או הטבה — ומי שגלש בלי מטרה פתאום עוצר, מתעניין ומרים טלפון. מבצע הוא לא הנחה, הוא סיבה טובה לפנות אליך דווקא עכשיו.</p>
            <p style="margin:0 0 10px 0; font-size:14px; color:#9f1239; line-height:1.5;">וכאן זה נהיה עוד יותר שווה: <strong>עסק שמפרסם מבצע מופיע ראשון בעמוד הבית</strong> — לפני כולם, בעין של כל הגולשים. בנוסף, המבצע שלך נכנס ל<strong>ניוזלטר המבצעים</strong> היוצא לקהילה, כך שההטבה שלך מגיעה ישר לתיבת המייל של לקוחות פוטנציאליים.</p>
            <p style="margin:0; font-size:14px; color:#9f1239; line-height:1.5;">הכל מתנהל מתוך לוח הבקרה שלך בקלות — הוסף מבצע קצר וקולע, עם תמונה ותאריך סיום, ותן לקהילה סיבה לבחור בך.</p>
            ${btn(areaUrl('promo'), 'פרסם מבצע עכשיו ←', '#be123c')}
        </div>

        <div style="background:#f0fdf4; border:1px solid #86efac; border-radius:10px; padding:16px; margin-bottom:12px;">
            <h3 style="color:#15803d; margin:0 0 6px 0; font-size:16px;">⭐ קבל המלצות מלקוחות מרוצים</h3>
            <p style="margin:0; font-size:14px; color:#166534; line-height:1.5;">ככל שתצבר יותר המלצות, העסק יופיע גבוה יותר בתוצאות החיפוש. בקש מלקוחות מרוצים להוסיף המלצה דרך דף העסק.</p>
            ${btn(areaUrl('send'), 'בקש המלצה מלקוחות ←', '#15803d')}
        </div>

        <div style="background:#eff6ff; border:1px solid #93c5fd; border-radius:10px; padding:16px; margin-bottom:12px;">
            <h3 style="color:#1d4ed8; margin:0 0 6px 0; font-size:16px;">✉️ שליחת מיילים פרסומיים / קבלת המלצה</h3>
            <p style="margin:0 0 14px 0; font-size:14px; color:#1e40af; line-height:1.5;">שלח את כרטיס העסק לחברים ומכרים או בקש מהם המלצה — כל שליחה מקדמת את העסק בדירוג ומרחיבה את חשיפתו.</p>
            <a href="${videoGuideUrl}" style="text-decoration:none; display:block; max-width:420px; margin:0 auto;">
                <div style="position:relative; border-radius:12px; overflow:hidden; box-shadow:0 6px 20px rgba(0,0,0,0.15);">
                    <img src="${GUIDE_VIDEO_POSTER_URL}" alt="צפו בסרטון ההדרכה" width="420" style="display:block; width:100%; height:auto; border:0;">
                    <div style="position:absolute; top:50%; left:50%; margin-top:-30px; margin-left:-30px; width:60px; height:60px; background:#0d9488; border:3px solid #ffffff; border-radius:50%; box-shadow:0 4px 16px rgba(0,0,0,0.35); text-align:center; line-height:54px; font-size:22px; color:#ffffff;">▶</div>
                </div>
            </a>
            <p style="text-align:center; color:#475569; font-size:13px; margin:10px 0 0;">🎬 לחיצה על התמונה תפתח את סרטון ההדרכה באתר</p>
            ${btn(areaUrl('send/email'), 'שלח פרסום עכשיו ←', '#1d4ed8')}
        </div>

        <div style="background:#faf5ff; border:1px solid #c4b5fd; border-radius:10px; padding:16px; margin-bottom:24px;">
            <h3 style="color:#6d28d9; margin:0 0 6px 0; font-size:16px;">📄 הוספת דף נחיתה אישי</h3>
            <p style="margin:0; font-size:14px; color:#5b21b6; line-height:1.5;">דף נחיתה אישי מאפשר לך להציג את העסק בעיצוב ייחודי ומותאם. ניתן להשתמש בו כדף העסק הראשי או כדף נוסף למבצעים וקמפיינים.</p>
            ${btn(areaUrl('landing-pages'), 'צור דף נחיתה ←', '#6d28d9')}
        </div>

        <div style="background:#fffbeb; border:1px solid #fcd34d; border-radius:10px; padding:16px; margin-bottom:24px;">
            <h3 style="color:#b45309; margin:0 0 8px 0; font-size:16px;">💡 יש לך טיפ, רעיון או מאמר לשתף?</h3>
            <p style="margin:0 0 10px 0; font-size:14px; color:#92400e; line-height:1.5;">אנו פותחים מדור חדש באתר — טיפים, רעיונות ומאמרים מאת בעלי עסקים, שיעשירו את הידע של הגולשים ויחשפו את המקצועיות שלך לעיני כולם. חושב שיש לך מה לכתוב? כתוב את המאמר או הטיפ שלך ישירות באזור האישי.</p>
            ${btn(`https://pirsum-hamonim.com/MyArticles?businessId=${encodeURIComponent(businessId)}`, 'כתוב מאמר או טיפ ←', '#b45309')}
        </div>

        <div style="text-align:center;">
            <a href="${dashboardUrl}"
               style="display:inline-block; background:#0d9488; color:white; padding:16px 40px; border-radius:50px; text-decoration:none; font-weight:700; font-size:17px; box-shadow:0 4px 12px rgba(13,148,136,0.3);">
                לניהול העסק באתר ←
            </a>
        </div>
    `;
}