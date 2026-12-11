// קישור חתום (HMAC-SHA256) להארכת מבצע מתוך מייל, ללא התחברות.
// החתימה קושרת את העסק, מספר הימים ותאריך תפוגת הקישור, כך שאי אפשר לשנות אותם בקישור.
// המפתח הוא סוד שרת (RESEND_API_KEY) ואינו נחשף לקליינט.
const encoder = new TextEncoder();
export const PROMO_EXTEND_DAYS = [7, 14, 30];
const LINK_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

async function hmacKey(): Promise<CryptoKey> {
    const secret = Deno.env.get('RESEND_API_KEY') || 'fallback-secret';
    return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

function base64url(bytes: Uint8Array): string {
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sign(businessId: string, days: number, exp: number): Promise<string> {
    const key = await hmacKey();
    const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(`promo-extend|${businessId}|${days}|${exp}`));
    return base64url(new Uint8Array(sig));
}

// מחזיר את שלושת הקישורים (7/14/30 ימים) לעסק
export async function createPromoExtendLinks(businessId: string, origin = 'https://pirsum-hamonim.com'): Promise<Record<number, string>> {
    const exp = Date.now() + LINK_LIFETIME_MS;
    const links: Record<number, string> = {};
    for (const days of PROMO_EXTEND_DAYS) {
        const s = await sign(businessId, days, exp);
        links[days] = `${origin}/extend-promo?b=${encodeURIComponent(businessId)}&d=${days}&e=${exp}&s=${s}`;
    }
    return links;
}

export async function verifyPromoExtend(businessId: string, days: number, exp: number, s: string): Promise<'ok' | 'expired' | 'invalid'> {
    if (!businessId || !PROMO_EXTEND_DAYS.includes(days) || !Number.isFinite(exp) || !s) return 'invalid';
    const expected = await sign(businessId, days, exp);
    if (expected.length !== s.length) return 'invalid';
    let diff = 0;
    for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ s.charCodeAt(i);
    if (diff !== 0) return 'invalid';
    return exp < Date.now() ? 'expired' : 'ok';
}
