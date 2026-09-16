// טוקן חתום (HMAC-SHA256) לאימות בעלות על כתובת מייל בזרימת ניהול העדפות ההתראות.
// מאפשר לבעל עסק לעדכן העדפות מקישור במייל ללא התחברות, מבלי שגורם זר שמכיר רק את הכתובת יוכל לשנות אותן.
// המפתח הוא סוד שרת (RESEND_API_KEY) — לעולם אינו נחשף לקליינט.

const encoder = new TextEncoder();

async function hmacKey(): Promise<CryptoKey> {
    const secret = Deno.env.get('RESEND_API_KEY') || 'fallback-secret';
    return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

function base64url(bytes: Uint8Array): string {
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function createNotifPrefsToken(email: string): Promise<string> {
    const key = await hmacKey();
    const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(String(email || '').trim().toLowerCase()));
    return base64url(new Uint8Array(sig));
}

export async function verifyNotifPrefsToken(token: string, email: string): Promise<boolean> {
    if (!token) return false;
    const expected = await createNotifPrefsToken(email);
    if (expected.length !== token.length) return false;
    let diff = 0;
    for (let i = 0; i < expected.length; i++) {
        diff |= expected.charCodeAt(i) ^ token.charCodeAt(i);
    }
    return diff === 0;
}