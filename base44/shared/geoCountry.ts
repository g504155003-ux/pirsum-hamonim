/**
 * זיהוי מדינת הגולש לפי כותרת CDN או לפי כתובת ה-IP שלו.
 * משמש לסינון דוח הפעילות היומי לתנועה מישראל בלבד.
 * אם המדינה אינה מזוהה מוחזר null — האירוע נרשם ללא מדינה.
 */

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; code: string | null }>();

const COUNTRY_HEADERS = ['cf-ipcountry', 'x-country-code', 'x-vercel-ip-country', 'x-geo-country'];

function headerCountry(req: Request): string | null {
    for (const name of COUNTRY_HEADERS) {
        const value = req.headers.get(name);
        if (value && /^[A-Za-z]{2}$/.test(value.trim())) return value.trim().toUpperCase();
    }
    return null;
}

/** קוד לגולש שאזור הזמן שלו מחוץ לישראל */
export const FOREIGN_COUNTRY = 'ZZ';

/**
 * ישראל / חו"ל לפי אזור הזמן של הדפדפן. כותרות ה-CDN וה-IP בפונקציות משקפות את
 * השרת של Base44 (תמיד US) ולא את הגולש, ולכן אין להסתמך עליהן.
 * אזור חסר או UTC — null (לא ידוע).
 */
export function countryFromTimezone(timezone: unknown): string | null {
    if (typeof timezone !== 'string') return null;
    if (/^(Asia\/(Jerusalem|Tel_Aviv|Hebron|Gaza)|Israel)$/.test(timezone)) return 'IL';
    return /^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)\/[\w+\-/]{1,50}$/.test(timezone)
        ? FOREIGN_COUNTRY
        : null;
}

/** מדינה מכותרות ה-CDN בלבד — ללא קריאת רשת, לשימוש בזרימות תדירות. */
export function countryFromHeaders(req: Request): string | null {
    return headerCountry(req);
}

export function clientIp(req: Request): string | null {
    const forwarded = req.headers.get('x-forwarded-for');
    if (forwarded) {
        const first = forwarded.split(',')[0].trim();
        if (first) return first;
    }
    return req.headers.get('x-real-ip') || req.headers.get('cf-connecting-ip') || null;
}

function isPrivateIp(ip: string): boolean {
    return ip.startsWith('10.')
        || ip.startsWith('127.')
        || ip.startsWith('192.168.')
        || ip.startsWith('172.16.')
        || ip === '::1'
        || ip === 'unknown';
}

async function lookupCountry(ip: string): Promise<string | null> {
    try {
        const res = await fetch(`https://api.country.is/${encodeURIComponent(ip)}`, {
            signal: AbortSignal.timeout(2500),
        });
        if (res.ok) {
            const data = await res.json();
            if (data?.country && /^[A-Za-z]{2}$/.test(data.country)) return String(data.country).toUpperCase();
        }
    } catch (_) {
        // ממשיכים לספק הגיבוי
    }
    try {
        const res = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,countryCode`, {
            signal: AbortSignal.timeout(2500),
        });
        const data = await res.json();
        if (data?.status === 'success' && data?.countryCode) return String(data.countryCode).toUpperCase();
    } catch (_) {
        // אין מדינה — האירוע יירשם ללא סינון
    }
    return null;
}

export async function countryCodeForRequest(req: Request): Promise<string | null> {
    const fromHeader = headerCountry(req);
    if (fromHeader) return fromHeader;

    const ip = clientIp(req);
    if (!ip || isPrivateIp(ip)) return null;

    const hit = cache.get(ip);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.code;

    const code = await lookupCountry(ip);
    if (cache.size > 2000) cache.clear();
    cache.set(ip, { at: Date.now(), code });
    return code;
}