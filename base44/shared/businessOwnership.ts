/**
 * זיהוי בעל העסק לצורך חסימת המלצה עצמית.
 * IP אינו חוסם (אנשים שונים חולקים IP) — הוא רק נשמר להצגת אזהרה למנהל.
 */

/** מייל לצורך השוואה: אותיות קטנות, ובגימייל ללא נקודות וללא תוספת +. */
export function normalizeEmail(value: unknown): string {
    const email = String(value ?? '').trim().toLowerCase();
    const [local, domain] = email.split('@');
    if (!local || !domain) return email;
    if (domain === 'gmail.com' || domain === 'googlemail.com') {
        return `${local.split('+')[0].replace(/\./g, '')}@gmail.com`;
    }
    return email;
}

export function ownershipReason(business: any, user: any, fingerprint: unknown): string | null {
    if (user) {
        const email = normalizeEmail(user.email);
        if (email && [business.owner_email, business.created_by].some((e) => normalizeEmail(e) === email)) return 'email';
        if (user.id && business.created_by_id === user.id) return 'creator';
    }
    if (typeof fingerprint === 'string' && fingerprint && (business.owner_fingerprints || []).includes(fingerprint)) {
        return 'fingerprint';
    }
    return null;
}

export function requestIp(req: Request): string {
    return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
        || req.headers.get('x-real-ip')
        || '';
}
