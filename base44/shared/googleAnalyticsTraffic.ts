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