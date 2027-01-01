import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { isBotUserAgent } from '../../shared/botDetection.ts';
import { escapeHtml } from '../../shared/escapeHtml.ts';
import { FOREIGN_COUNTRY } from '../../shared/geoCountry.ts';
import { fetchIsraelBusinessPageSources, fetchIsraelBusinessPageViews, fetchIsraelTraffic, resolvePropertyId } from '../../shared/googleAnalyticsTraffic.ts';

// דוח פעילות יומי לעסקים — נשלח לכתובות המנהלים הנבחרות (AdminNotificationRecipient)
// חלון הדיווח: היום הקלנדרי הקודם בחצות עד חצות לפי Asia/Jerusalem.
// מוחרגים אירועים של בוטים וסורקים מוכרים בלבד (לפי User-Agent).

const TIME_ZONE = 'Asia/Jerusalem';

const toArray = (res: any): any[] => Array.isArray(res) ? res : (res?.items || []);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ניסיון חוזר על מגבלת קצב (429) — כדי שכשל זמני לא יפיל את הדוח
async function withRetry<T>(fn: () => Promise<T>, attempts = 5): Promise<T> {
    let lastError: any;
    for (let i = 0; i < attempts; i++) {
        try {
            return await fn();
        } catch (err: any) {
            lastError = err;
            const msg = String(err?.message || err || '');
            const isRateLimit = /rate limit|429/i.test(msg);
            if (!isRateLimit || i === attempts - 1) throw err;
            const match = msg.match(/retry after (\d+)/i);
            const waitMs = match ? (Number(match[1]) + 3) * 1000 : 8000 * (i + 1);
            await sleep(Math.min(waitMs, 45000));
        }
    }
    throw lastError;
}

function jerusalemDateStr(d: Date): string {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(d);
}

// רגע חצות (שעון ירושלים) של תאריך קלנדרי — מוחזר כ-UTC
function jerusalemMidnightUtc(dateStr: string): Date {
    const guess = new Date(`${dateStr}T00:00:00Z`);
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: TIME_ZONE,
        hour12: false,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    }).formatToParts(guess);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
    const asLocal = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
    return new Date(guess.getTime() - (asLocal - guess.getTime()));
}

function shiftDate(dateStr: string, days: number): string {
    const d = new Date(`${dateStr}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}

function formatDateHe(dateStr: string): string {
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
}

function formatTimeHe(dateStr: string): string {
    return new Intl.DateTimeFormat('he-IL', {
        timeZone: TIME_ZONE,
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(dateStr));
}

async function fetchInWindow(entityApi: any, field: string, startISO: string, endISO: string): Promise<any[]> {
    const startMs = new Date(startISO).getTime();
    const endMs = new Date(endISO).getTime();
    try {
        return toArray(await withRetry(() => entityApi.filter({ [field]: { $gte: startISO, $lt: endISO } })));
    } catch (_) {
        // נופלים לשליפה רחבה ומסננים בצד השרת
    }
    try {
        const recent = toArray(await withRetry(() => entityApi.list('-created_date', 2000)));
        return recent.filter((r: any) => {
            const t = new Date(r?.[field] || r?.created_date || 0).getTime();
            return t >= startMs && t < endMs;
        });
    } catch (_) {
        return [];
    }
}

function emptyRow() {
    return { views: 0, engagement_seconds: 0, phone_reveals: 0, phone_calls: 0, whatsapp: 0, website_clicks: 0, messages: 0, recommendations: 0, sources: {} as Record<string, number> };
}

function rowTotal(r: any): number {
    return r.views + r.phone_reveals + r.phone_calls + r.whatsapp + r.website_clicks + r.messages + r.recommendations;
}

// זמן צפייה ממוצע לצפייה (דקות:שניות) — זמן מעורבות כולל מ-Google Analytics חלקי מספר הצפיות
function avgViewTime(engagementSeconds: number, views: number): string {
    if (!views || !engagementSeconds) return '—';
    return formatDuration(engagementSeconds / views);
}

function formatDuration(seconds: number): string {
    const total = Math.round(seconds);
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

// "חיפוש אורגני (Google): 2 · כניסה ישירה: 1"; צפיות ש-Google לא ייחסה למקור מוצגות כ"לא ידוע"
function sourcesText(sources: Record<string, number>, views: number): string {
    const all = { ...sources };
    const known = Object.values(all).reduce((sum, n) => sum + n, 0);
    if (known < views) all['לא ידוע'] = (all['לא ידוע'] || 0) + views - known;
    return Object.entries(all)
        .sort((a, b) => b[1] - a[1])
        .map(([label, n]) => `<span style="white-space:nowrap;">${escapeHtml(label)}: <b>${n}</b></span>`)
        .join(' · ');
}

function buildEmailHtml(reportDate: string, rows: any[], totals: any, origin: string, ga: any): string {
    const rowHtml = rows.length === 0
        ? `<tr><td colspan="9" style="padding:24px;text-align:center;color:#64748b;">לא נרשמה פעילות אנושית מזוהה ביום זה.</td></tr>`
        : rows.map((r, i) => {
            const bg = i % 2 === 0 ? '#ffffff' : '#f8fafc';
            const showSources = Boolean(ga?.sourcesLoaded) && r.views > 0;
            const mainRow = `
        <tr style="background-color:${bg};">
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:600;color:#0f172a;">${escapeHtml(r.name)}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#0f172a;">${r.views}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#0f172a;">${avgViewTime(r.engagement_seconds, r.views)}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#0f172a;">${r.phone_reveals}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#0f172a;">${r.phone_calls}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#0f172a;">${r.whatsapp}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#0f172a;">${r.has_website ? r.website_clicks : 'אין'}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#0f172a;">${r.messages}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center;color:#0f172a;">${r.recommendations}</td>
        </tr>`;
            if (!showSources) return mainRow;
            return `${mainRow.replaceAll('border-bottom:1px solid #e2e8f0;', '')}
        <tr style="background-color:${bg};">
          <td colspan="9" style="padding:0 12px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-size:12px;line-height:1.6;color:#475569;">מאיפה הגיעו: ${sourcesText(r.sources, r.views)}</td>
        </tr>`;
        }).join('');

    const sourcesBlock = ga?.sourcesLoaded && totals.views > 0
        ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 18px;margin-top:20px;text-align:right;">
      <div style="font-size:15px;font-weight:800;color:#0f172a;">מאיפה הגיעו לדפי העסקים — סיכום</div>
      <div style="font-size:14px;line-height:1.8;color:#0f172a;margin-top:6px;">${sourcesText(totals.sources, totals.views)}</div>
    </div>`
        : '';

    const num = (v: any) => Number(v || 0).toLocaleString('he-IL');
    const gaBlock = ga
        ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px 18px;margin:0 0 20px;text-align:right;">
      <div style="font-size:15px;font-weight:800;color:#0f172a;">תנועה מישראל — לפי Google Analytics</div>
      <div style="font-size:13px;color:#64748b;margin:4px 0 12px;">תנועת האתר ביום ${formatDateHe(reportDate)} שמקורה בישראל בלבד.</div>
      <table style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="width:33%;text-align:center;padding:6px 4px;">
            <div style="font-size:22px;font-weight:800;color:#0f172a;">${num(ga.activeUsers)}</div>
            <div style="font-size:12px;color:#64748b;">משתמשים פעילים</div>
          </td>
          <td style="width:34%;text-align:center;padding:6px 4px;border-right:1px solid #e2e8f0;border-left:1px solid #e2e8f0;">
            <div style="font-size:22px;font-weight:800;color:#0f172a;">${num(ga.sessions)}</div>
            <div style="font-size:12px;color:#64748b;">סשנים</div>
          </td>
          <td style="width:33%;text-align:center;padding:6px 4px;">
            <div style="font-size:22px;font-weight:800;color:#0f172a;">${num(ga.pageViews)}</div>
            <div style="font-size:12px;color:#64748b;">צפיות בעמודים</div>
          </td>
        </tr>
      </table>
      <div style="font-size:12px;color:#94a3b8;margin-top:10px;">סה״כ בכל המדינות: ${num(ga.totalActiveUsers)} משתמשים פעילים · ${num(ga.totalPageViews)} צפיות — תנועה מחוץ לישראל מוחרגת מהמספרים למעלה.</div>
    </div>`
        : `<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:12px 16px;margin:0 0 20px;font-size:13px;color:#9a3412;">לא ניתן היה לשלוף נתוני Google Analytics עבור יום זה.</div>`;

    return `<!DOCTYPE html>
<html dir="rtl" lang="he">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>סיכום פעילות יומי — ${formatDateHe(reportDate)}</title></head>
<body style="margin:0;padding:20px;background-color:#f1f5f9;font-family:'Assistant','Heebo',Arial,sans-serif;">
<div style="max-width:820px;margin:0 auto;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.08);">
  <div style="background:#dc2626;padding:24px 28px;">
    <div style="color:#ffffff;font-size:22px;font-weight:800;">פרסום המונים</div>
    <div style="color:#fee2e2;font-size:15px;margin-top:4px;">סיכום פעילות יומי</div>
  </div>
  <div style="padding:28px;text-align:right;direction:rtl;color:#0f172a;">
    <h1 style="font-size:22px;margin:0 0 6px;">פעילות ביום ${formatDateHe(reportDate)}</h1>
    <p style="margin:0 0 20px;color:#64748b;font-size:15px;">הנתונים מתייחסים לחצות עד חצות (שעון ישראל) של היום החולף, בהחרגת בוטים וסורקים מזוהים ובהצגת תנועה מישראל בלבד.</p>

    ${gaBlock}

    <table style="width:100%;border-collapse:collapse;font-size:14px;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <thead>
        <tr style="background:#f1f5f9;color:#0f172a;">
          <th style="padding:10px 12px;text-align:right;font-weight:800;border-bottom:1px solid #e2e8f0;">עסק</th>
          <th style="padding:10px 8px;text-align:center;font-weight:800;border-bottom:1px solid #e2e8f0;">צפיות</th>
          <th style="padding:10px 8px;text-align:center;font-weight:800;border-bottom:1px solid #e2e8f0;">זמן צפייה ממוצע (דקות)</th>
          <th style="padding:10px 8px;text-align:center;font-weight:800;border-bottom:1px solid #e2e8f0;">הצגת טלפון</th>
          <th style="padding:10px 8px;text-align:center;font-weight:800;border-bottom:1px solid #e2e8f0;">חיוגים</th>
          <th style="padding:10px 8px;text-align:center;font-weight:800;border-bottom:1px solid #e2e8f0;">וואטסאפ</th>
          <th style="padding:10px 8px;text-align:center;font-weight:800;border-bottom:1px solid #e2e8f0;">מעבר לאתר העסק</th>
          <th style="padding:10px 8px;text-align:center;font-weight:800;border-bottom:1px solid #e2e8f0;">פניות</th>
          <th style="padding:10px 8px;text-align:center;font-weight:800;border-bottom:1px solid #e2e8f0;">המלצות</th>
        </tr>
      </thead>
      <tbody>${rowHtml}</tbody>
      <tfoot>
        <tr style="background:#0f172a;color:#ffffff;font-weight:800;">
          <td style="padding:12px;text-align:right;">סה״כ (${rows.length} עסקים)</td>
          <td style="padding:12px 8px;text-align:center;">${totals.views}</td>
          <td style="padding:12px 8px;text-align:center;">${totals.engagement_seconds ? `<span style="white-space:nowrap;">ממוצע ${avgViewTime(totals.engagement_seconds, totals.views)}</span><br><span style="white-space:nowrap;font-size:12px;font-weight:400;">סה״כ ${formatDuration(totals.engagement_seconds)}</span>` : '—'}</td>
          <td style="padding:12px 8px;text-align:center;">${totals.phone_reveals}</td>
          <td style="padding:12px 8px;text-align:center;">${totals.phone_calls}</td>
          <td style="padding:12px 8px;text-align:center;">${totals.whatsapp}</td>
          <td style="padding:12px 8px;text-align:center;">${totals.website_clicks}</td>
          <td style="padding:12px 8px;text-align:center;">${totals.messages}</td>
          <td style="padding:12px 8px;text-align:center;">${totals.recommendations}</td>
        </tr>
      </tfoot>
    </table>

    ${sourcesBlock}

    <div style="background:#f8fafc;border-right:4px solid #dc2626;border-radius:8px;padding:12px 16px;margin-top:20px;font-size:13px;color:#475569;">
      הצפיות וזמן הצפייה לפי עסק נלקחים מ-Google Analytics ומציגים תנועה מישראל בלבד, ללא מנהלים מחוברים. זמן הצפייה הוא זמן מעורבות פעילה בדף (ממוצע לצפייה, ובעסק עם כמה דפים — ממוצע משוקלל של כולם); לא כולל זמן שהלשונית פתוחה ברקע.${ga?.sourcesLoaded ? ' "מאיפה הגיעו" מציין איך הגולש הגיע לאתר בביקור שבו צפה בדף העסק; "כניסה ישירה" היא הקלדת הכתובת, סימנייה או קישור ש-Google לא זיהתה את מקורו.' : ga ? ' <b>לא ניתן היה לשלוף את מקורות ההגעה ליום זה.</b>' : ''}${ga && ga.adminFiltered === false ? ' <b>שים לב: סינון המנהלים בצפיות עדיין לא פעיל — חסרה הגדרה ב-Google Analytics.</b>' : ''} הלחיצות והפניות נרשמות באתר, בהחרגת בוטים וסורקים מוכרים ובהחרגת תנועה שזוהתה מחוץ לישראל.
    </div>
    <p style="margin:18px 0 0;font-size:14px;color:#475569;">לצפייה מלאה: <a href="${origin}/AdminAnalytics" style="color:#dc2626;font-weight:700;text-decoration:none;">אנליטיקס בממשק הניהול</a></p>
  </div>
  <div style="background:#f8f9fa;padding:16px;text-align:center;font-size:12px;color:#94a3b8;border-top:1px solid #e5e7eb;">
    נשלח אוטומטית בשעה ${formatTimeHe(new Date().toISOString())} · פרסום המונים
  </div>
</div>
</body>
</html>`;
}

export default async function (req: Request): Promise<Response> {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json().catch(() => ({}));
        const { date: requestedDate, dryRun, resend } = body || {};

        // הרצה מתוזמנת מגיעה ללא משתמש; משתמש מחובר חייב להיות מנהל
        let user = null;
        try {
            user = await base44.auth.me();
        } catch (_) {
            user = null;
        }
        if (user && user.role !== 'admin') {
            return Response.json({ error: 'Forbidden' }, { status: 403 });
        }
        // קריאה ללא משתמש (התזמון היומי) רשאית רק לשלוח את הדוח הרגיל, פעם אחת, בלי לקבל נתונים בחזרה
        if (!user && (requestedDate || dryRun || resend)) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const todayStr = jerusalemDateStr(new Date());
        const reportDate = requestedDate || shiftDate(todayStr, -1);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(reportDate)) {
            return Response.json({ error: 'Invalid date, expected YYYY-MM-DD' }, { status: 400 });
        }

        const startISO = jerusalemMidnightUtc(reportDate).toISOString();
        const endISO = jerusalemMidnightUtc(shiftDate(reportDate, 1)).toISOString();

        // מניעת שליחה כפולה לאותו יום
        const sentKey = `daily_activity_summary_sent_${reportDate}`;
        const alreadySent = toArray(await withRetry(() => base44.asServiceRole.entities.SystemSetting.filter({ key: sentKey })));
        if (!dryRun && !resend && alreadySent.length > 0) {
            return Response.json({ success: true, skipped: true, message: 'הדוח היומי כבר נשלח עבור יום זה', date: reportDate });
        }

        const [eventsRaw, messagesRaw, recommendationsRaw] = await Promise.all([
            fetchInWindow(base44.asServiceRole.entities.BusinessAnalyticsEvent, 'timestamp', startISO, endISO),
            fetchInWindow(base44.asServiceRole.entities.ContactMessage, 'sent_date', startISO, endISO),
            fetchInWindow(base44.asServiceRole.entities.Recommendation, 'created_date', startISO, endISO),
        ]);

        const perBusiness = new Map<string, any>();
        const rowFor = (businessId: string) => {
            if (!perBusiness.has(businessId)) perBusiness.set(businessId, emptyRow());
            return perBusiness.get(businessId);
        };

        let excludedBotEvents = 0;
        let excludedForeignEvents = 0;
        for (const event of eventsRaw) {
            if (!event?.business_id) continue;
            if (event.is_bot === true || isBotUserAgent(event.user_agent)) {
                excludedBotEvents++;
                continue;
            }
            // רק זיהוי לפי אזור הזמן נחשב; "US" באירועים ישנים הוא מיקום השרת ולא הגולש
            if (event.country === FOREIGN_COUNTRY) {
                excludedForeignEvents++;
                continue;
            }
            if (event.event_type === 'page_view') continue; // הצפיות מגיעות מ-Google Analytics
            const row = rowFor(event.business_id);
            if (event.event_type === 'phone_revealed') row.phone_reveals++;
            else if (event.event_type === 'phone_call') row.phone_calls++;
            else if (event.event_type === 'whatsapp_click') row.whatsapp++;
            else if (event.event_type === 'website_click') row.website_clicks++;
        }

        for (const msg of messagesRaw) {
            if (!msg?.business_id) continue;
            rowFor(msg.business_id).messages++;
        }
        for (const rec of recommendationsRaw) {
            if (!rec?.business_id) continue;
            rowFor(rec.business_id).recommendations++;
        }

        // צפיות לפי עסק מ-Google Analytics (ישראל בלבד) — כשל כאן לא מונע את שליחת הדוח
        let ga = null;
        try {
            const { accessToken } = await base44.asServiceRole.connectors.getConnection('google_analytics');
            const savedProperty = toArray(await withRetry(() => base44.asServiceRole.entities.SystemSetting.filter({ key: 'google_analytics_property_id' })));
            const propertyId = await resolvePropertyId(accessToken, savedProperty[0]?.value || null);
            ga = await fetchIsraelTraffic(accessToken, propertyId, reportDate);

            const { rows: pageViews, adminFiltered } = await fetchIsraelBusinessPageViews(accessToken, propertyId, reportDate);
            ga.adminFiltered = adminFiltered;
            // כתובת דף העסק מסתיימת ב-8 התווים הראשונים של מזהה העסק
            const needed = new Set(pageViews.map((p) => p.shortId).filter(Boolean) as string[]);
            const idByShortId = new Map<string, string>();
            if (needed.size > 0) {
                const activeBusinesses = toArray(await withRetry(() => base44.asServiceRole.entities.Business.filter({ is_active: true })));
                for (const business of activeBusinesses) {
                    const shortId = String(business?.id || '').slice(0, 8).toLowerCase();
                    if (needed.has(shortId)) idByShortId.set(shortId, business.id);
                }
            }
            for (const pv of pageViews) {
                if (!pv.shortId) continue;
                const businessId = idByShortId.get(pv.shortId);
                if (!businessId) continue;
                const gaRow = rowFor(businessId);
                gaRow.views += pv.views;
                gaRow.engagement_seconds += pv.engagementSeconds;
            }

            // מקורות ההגעה — כשל כאן לא פוגע בשאר הדוח
            try {
                const pageSources = await fetchIsraelBusinessPageSources(accessToken, propertyId, reportDate, adminFiltered);
                for (const ps of pageSources) {
                    const businessId = ps.shortId ? idByShortId.get(ps.shortId) : null;
                    if (!businessId) continue;
                    const { sources } = rowFor(businessId);
                    sources[ps.label] = (sources[ps.label] || 0) + ps.views;
                }
                ga.sourcesLoaded = true;
            } catch (err) {
                console.error('sendDailyActivitySummary traffic sources error:', err);
            }
        } catch (err) {
            console.error('sendDailyActivitySummary google analytics error:', err);
        }

        const businessIds = [...perBusiness.keys()];
        const businessNameById = new Map<string, string>();
        const businessesWithWebsite = new Set<string>();
        // שליפה בקבוצות של 100 מזהים — מספר בקשות קטן וקבוע, בלי בקשה לכל עסק
        for (let i = 0; i < businessIds.length; i += 100) {
            const chunk = businessIds.slice(i, i + 100);
            try {
                const businesses = toArray(await withRetry(() => base44.asServiceRole.entities.Business.filter({ id: { $in: chunk } })));
                for (const b of businesses) {
                    businessNameById.set(b.id, b.name || 'עסק ללא שם');
                    if (String(b.website_url || '').trim()) businessesWithWebsite.add(b.id);
                }
            } catch (err) {
                console.error('sendDailyActivitySummary business names error:', err);
            }
        }

        const rows = [...perBusiness.entries()]
            .map(([businessId, data]) => ({
                business_id: businessId,
                name: businessNameById.get(businessId) || 'עסק לא ידוע',
                ...data,
                has_website: businessesWithWebsite.has(businessId),
                // לעסק בלי אתר מוצג "אין", ולכן הלחיצות שלו לא נספרות גם בסה״כ
                website_clicks: businessesWithWebsite.has(businessId) ? data.website_clicks : 0,
            }))
            .filter((r) => rowTotal(r) > 0)
            .sort((a, b) => rowTotal(b) - rowTotal(a));

        const totals = rows.reduce((acc, r) => {
            acc.views += r.views;
            acc.engagement_seconds += r.engagement_seconds;
            acc.phone_reveals += r.phone_reveals;
            acc.phone_calls += r.phone_calls;
            acc.whatsapp += r.whatsapp;
            acc.website_clicks += r.website_clicks;
            acc.messages += r.messages;
            acc.recommendations += r.recommendations;
            for (const [label, n] of Object.entries(r.sources as Record<string, number>)) {
                acc.sources[label] = (acc.sources[label] || 0) + n;
            }
            return acc;
        }, emptyRow());

        const recipientsRaw = toArray(await withRetry(() => base44.asServiceRole.entities.AdminNotificationRecipient.filter({ is_active: true })));
        const recipients = [...new Set(recipientsRaw.map((r: any) => (r.email || '').trim().toLowerCase()).filter(Boolean))];

        const origin = 'https://pirsum-hamonim.com';
        const html = buildEmailHtml(reportDate, rows, totals, origin, ga);
        const subject = `📊 סיכום פעילות יומי — ${formatDateHe(reportDate)}`;

        if (dryRun) {
            return Response.json({
                success: true,
                dry_run: true,
                date: reportDate,
                window: { start: startISO, end: endISO },
                businesses_count: rows.length,
                totals,
                excluded_bot_events: excludedBotEvents,
                excluded_foreign_events: excludedForeignEvents,
                google_analytics: ga,
                recipients,
                rows,
            });
        }

        if (recipients.length === 0) {
            return Response.json({ success: false, reason: 'no_recipients', message: 'לא הוגדרו כתובות מנהלים פעילות לקבלת הדוח', date: reportDate });
        }

        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
        if (!RESEND_API_KEY) {
            return Response.json({ error: 'RESEND_API_KEY not configured' }, { status: 500 });
        }

        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${RESEND_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: 'סיכום פעילות - פרסום המונים <info@pirsum-hamonim.com>',
                to: recipients,
                subject,
                html,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text().catch(() => '');
            console.error('sendDailyActivitySummary resend error:', response.status, errorText);
            return Response.json({ success: false, error: `Resend ${response.status}`, ...(user && { details: errorText }) }, { status: 502 });
        }

        const data = await response.json().catch(() => ({}));

        await base44.asServiceRole.entities.SystemSetting.create({
            key: sentKey,
            value: JSON.stringify({
                sent_at: new Date().toISOString(),
                recipients,
                businesses_count: rows.length,
                totals,
                resend_email_id: data?.id || null,
            }),
            is_enabled: true,
            description: `סיכום פעילות יומי שנשלח עבור ${reportDate}`,
        }).catch(() => {});

        if (!user) return Response.json({ success: true, date: reportDate });

        return Response.json({
            success: true,
            date: reportDate,
            businesses_count: rows.length,
            totals,
            excluded_bot_events: excludedBotEvents,
            recipients,
        });
    } catch (error) {
        console.error('sendDailyActivitySummary error:', error);
        return Response.json({ error: 'Internal error' }, { status: 500 });
    }
}