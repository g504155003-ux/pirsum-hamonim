import { createClientFromRequest } from 'npm:@base44/sdk@0.8.41';
import { isSendRestrictedToday } from '../../shared/sendRestrictions.ts';
import { kicker, h1, h2, p, stats, notice, card, button, C } from '../../shared/mchadashEmail.ts';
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

            const subject = `📊 סיכום חודשי: הביצועים של "${business.name}" במ׳חדש`;

            try {
                const emailResult = await base44.asServiceRole.functions.invoke('sendEmailViaResend', {
                    to: ownerEmail,
                    subject,
                    html,
                    from_name: 'מ׳חדש - סיכום חודשי'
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
                        from_name: 'מ׳חדש - סיכום חודשי',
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
    const landingStatus = hasLanding
        ? notice('קיים דף נחיתה פרטי', undefined, 'green')
        : notice('עדיין ללא דף נחיתה פרטי', undefined, 'yellow');

    return [
        kicker('סיכום חודשי'),
        h1(`סיכום חודשי — ${businessName}`),
        p('הנה סיכום הביצועים של העסק שלך במ׳חדש בחודש האחרון.', { muted: true }),

        h2('נתוני ביצועים'),
        stats([
            [monthlyViews.toLocaleString(), 'צפיות בחודש האחרון'],
            [totalViews.toLocaleString(), 'צפיות מצטברות מתחילת הפרסום'],
            [recCount.toLocaleString(), 'המלצות שהתקבלו'],
        ]),
        landingStatus,

        h2('כיצד לקדם את העסק עוד יותר?'),

        notice(
            p('צרכנים אוהבים מבצעים. מילה אחת טובה על מחיר, מתנה או הטבה — ומי שגלש בלי מטרה פתאום עוצר, מתעניין ומרים טלפון. מבצע הוא לא הנחה, הוא סיבה טובה לפנות אליך דווקא עכשיו.', { small: true }) +
            p('וכאן זה נהיה עוד יותר שווה: <strong>עסק שמפרסם מבצע מופיע ראשון בעמוד הבית</strong> — לפני כולם, בעין של כל הגולשים. בנוסף, המבצע שלך נכנס ל<strong>ניוזלטר המבצעים</strong> היוצא לקהילה, כך שההטבה שלך מגיעה ישר לתיבת המייל של לקוחות פוטנציאליים.', { small: true }) +
            p('הכל מתנהל מתוך לוח הבקרה שלך בקלות — הוסף מבצע קצר וקולע, עם תמונה ותאריך סיום, ותן לקהילה סיבה לבחור בך.', { small: true }) +
            button(areaUrl('promo'), 'פרסם מבצע עכשיו ←', 'yellow'),
            'הוספת מבצע — הדרך המהירה לתפוס את העין',
            'yellow'
        ),

        notice(
            p('ככל שתצבר יותר המלצות, העסק יופיע גבוה יותר בתוצאות החיפוש. בקש מלקוחות מרוצים להוסיף המלצה דרך דף העסק.', { small: true }) +
            button(areaUrl('send'), 'בקש המלצה מלקוחות ←', 'green'),
            'קבל המלצות מלקוחות מרוצים',
            'green'
        ),

        notice(
            p('שלח את כרטיס העסק לחברים ומכרים או בקש מהם המלצה — כל שליחה מקדמת את העסק בדירוג ומרחיבה את חשיפתו.', { small: true }) +
            button(areaUrl('send/email'), 'שלח פרסום עכשיו ←', 'blue'),
            'שליחת מיילים פרסומיים / קבלת המלצה',
            'blue'
        ),
        card(
            `<strong>צפו בסרטון ההדרכה</strong><br><span style="color:${C.muted};font-size:13px;">לחיצה על התמונה תפתח את סרטון ההדרכה באתר</span>`,
            { image: GUIDE_VIDEO_POSTER_URL, href: videoGuideUrl }
        ),

        notice(
            p('דף נחיתה אישי מאפשר לך להציג את העסק בעיצוב ייחודי ומותאם. ניתן להשתמש בו כדף העסק הראשי או כדף נוסף למבצעים וקמפיינים.', { small: true }) +
            button(areaUrl('landing-pages'), 'צור דף נחיתה ←', 'blue'),
            'הוספת דף נחיתה אישי',
            'blue'
        ),

        notice(
            p('אנו פותחים מדור חדש באתר — טיפים, רעיונות ומאמרים מאת בעלי עסקים, שיעשירו את הידע של הגולשים ויחשפו את המקצועיות שלך לעיני כולם. חושב שיש לך מה לכתוב? כתוב את המאמר או הטיפ שלך ישירות באזור האישי.', { small: true }) +
            button(`https://pirsum-hamonim.com/MyArticles?businessId=${encodeURIComponent(businessId)}`, 'כתוב מאמר או טיפ ←', 'yellow'),
            'יש לך טיפ, רעיון או מאמר לשתף?',
            'yellow'
        ),

        button(dashboardUrl, 'לניהול העסק באתר ←'),
    ].join('');
}