/**
 * שליפת נתוני תנועה מ-Google Analytics 4 (Data API) עבור תאריך נתון,
 * עם פילוח לפי מדינה — הדוח היומי מציג רק תנועה מישראל.
 */

const GA_ADMIN_URL = 'https://analyticsadmin.googleapis.com/v1beta';
const GA_DATA_URL = 'https://analyticsdata.googleapis.com/v1beta';

export type GaCountryTraffic = {
    propertyId: string;
    activeUsers: number;
    sessions: number;
    pageViews: number;
    totalActiveUsers: number;
    totalPageViews: number;
};

async function gaFetch(url: string, accessToken: string, init: RequestInit = {}) {
    const res = await fetch(url, {
        ...init,
        headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            ...(init.headers || {}),
        },
        signal: AbortSignal.timeout(20000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `Google Analytics ${res.status}`);
    return data;
}

// מזהה הנכס: ערך שמור אם קיים, אחרת הנכס הראשון בחשבון
export async function resolvePropertyId(accessToken: string, preferredId?: string | null): Promise<string> {
    if (preferredId) return String(preferredId).replace('properties/', '');

    const data = await gaFetch(`${GA_ADMIN_URL}/accountSummaries`, accessToken);
    const properties: { id: string; name: string }[] = [];
    for (const account of (data?.accountSummaries || [])) {
        for (const prop of (account?.propertySummaries || [])) {
            properties.push({
                id: String(prop?.property || '').replace('properties/', ''),
                name: prop?.displayName || '',
            });
        }
    }
    if (properties.length === 0) throw new Error('לא נמצא נכס Google Analytics');
    const preferred = properties.find((p) => /pirsum|פרסום|hamonim/i.test(p.name));
    return (preferred || properties[0]).id;
}

export async function fetchIsraelTraffic(accessToken: string, propertyId: string, date: string): Promise<GaCountryTraffic> {
    const data = await gaFetch(`${GA_DATA_URL}/properties/${propertyId}:runReport`, accessToken, {
        method: 'POST',
        body: JSON.stringify({
            dateRanges: [{ startDate: date, endDate: date }],
            dimensions: [{ name: 'country' }],
            metrics: [{ name: 'activeUsers' }, { name: 'sessions' }, { name: 'screenPageViews' }],
            limit: 200,
        }),
    });

    const totals = { activeUsers: 0, sessions: 0, pageViews: 0 };
    const israel = { activeUsers: 0, sessions: 0, pageViews: 0 };

    for (const row of (data?.rows || [])) {
        const country = row?.dimensionValues?.[0]?.value || '';
        const [activeUsers, sessions, pageViews] = (row?.metricValues || []).map((m: any) => Number(m?.value || 0));
        totals.activeUsers += activeUsers || 0;
        totals.sessions += sessions || 0;
        totals.pageViews += pageViews || 0;
        if (country === 'Israel') {
            israel.activeUsers += activeUsers || 0;
            israel.sessions += sessions || 0;
            israel.pageViews += pageViews || 0;
        }
    }

    return {
        propertyId,
        activeUsers: israel.activeUsers,
        sessions: israel.sessions,
        pageViews: israel.pageViews,
        totalActiveUsers: totals.activeUsers,
        totalPageViews: totals.pageViews,
    };
}

export type GaPageViews = { path: string; views: number; engagementSeconds: number; shortId: string | null };

const SHORT_ID_RE = /-([a-f0-9]{8})$/i;

// כתובות דפי עסק באתר: /b/שם-עסק-XXXXXXXX, /lp/שם-עסק-XXXXXXXX/עמוד, /שם-עסק-XXXXXXXX/קטגוריה/עיר
export function shortIdFromPath(path: string): string | null {
    let decoded = path || '';
    try {
        decoded = decodeURIComponent(decoded);
    } catch (_) {
        // נתיב לא תקין — לא מזוהה כעסק
    }
    for (const segment of decoded.split('/')) {
        const match = segment.match(SHORT_ID_RE);
        if (match) return match[1].toLowerCase();
    }
    return null;
}

// צפיות בדפי עסק לפי נתיב, בתנועה מישראל בלבד
// adminFiltered=false כשהממד המותאם is_admin עדיין לא הוגדר ב-Google Analytics (הסינון לא פועל)
export async function fetchIsraelBusinessPageViews(accessToken: string, propertyId: string, date: string): Promise<{ rows: GaPageViews[]; adminFiltered: boolean }> {
    const israelFilter = { filter: { fieldName: 'country', stringFilter: { matchType: 'EXACT', value: 'Israel' } } };
    const notAdminFilter = {
        notExpression: { filter: { fieldName: 'customUser:is_admin', stringFilter: { matchType: 'EXACT', value: 'true' } } },
    };
    const run = (dimensionFilter: any) => gaFetch(`${GA_DATA_URL}/properties/${propertyId}:runReport`, accessToken, {
        method: 'POST',
        body: JSON.stringify({
            dateRanges: [{ startDate: date, endDate: date }],
            dimensions: [{ name: 'pagePath' }],
            metrics: [{ name: 'screenPageViews' }, { name: 'userEngagementDuration' }],
            dimensionFilter,
            orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
            limit: 1000,
        }),
    });

    let data: any;
    let adminFiltered = true;
    try {
        data = await run({ andGroup: { expressions: [israelFilter, notAdminFilter] } });
    } catch (err) {
        console.warn('GA admin filter unavailable (custom dimension is_admin not defined?):', err);
        adminFiltered = false;
        data = await run(israelFilter);
    }

    const rows: GaPageViews[] = [];
    for (const row of (data?.rows || [])) {
        const path = row?.dimensionValues?.[0]?.value || '';
        const views = Number(row?.metricValues?.[0]?.value || 0);
        const engagementSeconds = Number(row?.metricValues?.[1]?.value || 0);
        if (views > 0) rows.push({ path, views, engagementSeconds, shortId: shortIdFromPath(path) });
    }
    return { rows, adminFiltered };
}

export type GaPageSource = { shortId: string | null; label: string; views: number };

const SEARCH_ENGINES: Record<string, string> = { google: 'Google', bing: 'Bing', yahoo: 'Yahoo', duckduckgo: 'DuckDuckGo', ecosia: 'Ecosia', yandex: 'Yandex' };
const AI_SOURCE_RE = /chatgpt|openai|perplexity|gemini|copilot|claude\.ai/i;

// תרגום מקור ההגעה של Google Analytics לתיאור קצר בעברית
export function trafficSourceLabel(source: string, medium: string, channel: string): string {
    const src = (source || '').trim().slice(0, 60);
    const med = (medium || '').trim().toLowerCase().slice(0, 40);
    const named = src && !src.startsWith('(') ? src : '';
    const withName = (label: string, name = named) => name ? `${label} (${name})` : label;

    if (src === '(direct)') return 'כניסה ישירה';
    if (AI_SOURCE_RE.test(src)) return withName('כלי AI');
    if (/^(cpc|ppc|paid.*|display|cpm|banner)$/.test(med) || /^Paid |^Display$|^Cross-network$/.test(channel)) return withName('פרסום ממומן');
    if (med === 'organic' || channel === 'Organic Search') return withName('חיפוש אורגני', SEARCH_ENGINES[src.toLowerCase()] || named);
    if (/^e-?mail$/.test(med) || channel === 'Email') return withName('קישור במייל');
    if (/whatsapp|^wa\.me$/i.test(src)) return 'וואטסאפ';
    if (channel === 'Organic Social' || channel === 'Organic Video') return withName('רשת חברתית');
    if (med === 'referral' || channel === 'Referral') return withName('קישור מאתר');
    if (!named) return 'לא ידוע';
    return med && !med.startsWith('(') ? `${named} / ${med}` : named;
}

// מקורות ההגעה של הצפיות בדפי עסק: איך הגולש הגיע לאתר בביקור שבו צפה בדף (ישראל בלבד)
export async function fetchIsraelBusinessPageSources(accessToken: string, propertyId: string, date: string, excludeAdmins: boolean): Promise<GaPageSource[]> {
    const israelFilter = { filter: { fieldName: 'country', stringFilter: { matchType: 'EXACT', value: 'Israel' } } };
    const notAdminFilter = {
        notExpression: { filter: { fieldName: 'customUser:is_admin', stringFilter: { matchType: 'EXACT', value: 'true' } } },
    };
    const data = await gaFetch(`${GA_DATA_URL}/properties/${propertyId}:runReport`, accessToken, {
        method: 'POST',
        body: JSON.stringify({
            dateRanges: [{ startDate: date, endDate: date }],
            dimensions: [{ name: 'pagePath' }, { name: 'sessionSource' }, { name: 'sessionMedium' }, { name: 'sessionDefaultChannelGroup' }],
            metrics: [{ name: 'screenPageViews' }],
            dimensionFilter: excludeAdmins ? { andGroup: { expressions: [israelFilter, notAdminFilter] } } : israelFilter,
            orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
            limit: 5000,
        }),
    });

    const rows: GaPageSource[] = [];
    for (const row of (data?.rows || [])) {
        const [path, source, medium, channel] = (row?.dimensionValues || []).map((d: any) => d?.value || '');
        const views = Number(row?.metricValues?.[0]?.value || 0);
        const shortId = shortIdFromPath(path);
        if (views > 0 && shortId) rows.push({ shortId, label: trafficSourceLabel(source, medium, channel), views });
    }
    return rows;
}