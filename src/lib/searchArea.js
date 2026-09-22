/**
 * זיהוי אזור בשאילתת חיפוש וסינון עסקים לפי אזור מבוקש.
 * עסק "משרת" עיר אם הוא מוגדר בה, או בארצי/כל הארץ, או באזור רחב שמכסה אותה.
 */

const GUSH_DAN_CITIES = ['בני ברק', 'תל אביב', 'רמת גן', 'גבעתיים', 'חולון', 'בת ים', 'פתח תקווה', 'אור יהודה', 'קרית אונו', 'קריית אונו', 'סביון', 'אלעד', 'יהוד', 'יהוד מונוסון', 'גני תקווה', 'גבעת שמואל', 'ראשון לציון', 'רחובות', 'נס ציונה', 'אזור'];
const MERKAZ_CITIES = ['מודיעין', 'לוד', 'רמלה', 'שוהם', 'נתניה', 'חדרה', 'יבנה', 'אבן יהודה', 'כפר סבא', 'הרצליה', 'רעננה', 'מבשרת ציון', 'אורנית'];
const REGION_NAMES = ['גוש דן', 'מרכז'];
const NATIONAL_TERMS = ['ארצי', 'כל הארץ'];

export const regionsForCity = (city) => {
    if (GUSH_DAN_CITIES.includes(city)) return ['גוש דן', 'מרכז'];
    if (MERKAZ_CITIES.includes(city)) return ['מרכז'];
    return [];
};

export const businessServesArea = (business, requested) => {
    const locs = [
        ...(business.locations || []),
        ...(business.addresses || []).map(a => a.city),
    ].map(l => (l || '').trim().toLowerCase()).filter(Boolean);
    if (!locs.length) return false;
    if (locs.some(l => NATIONAL_TERMS.includes(l))) return true;
    const req = requested.toLowerCase();
    if (locs.some(l => l === req || l.includes(req))) return true;
    if (REGION_NAMES.includes(requested)) {
        // גוש דן הוא חלק מהמרכז
        if (requested === 'גוש דן' && locs.includes('מרכז')) return true;
        return false;
    }
    return regionsForCity(requested).some(r => locs.includes(r.toLowerCase()));
};

/**
 * מזהה אזור (עיר/אזור/ארצי) בתוך שאילתת החיפוש — כולל תחילית "ב".
 * מחזיר { location, essence } כאשר essence = השאילתה בלי האזור,
 * או null אם לא זוהה אזור או שהשאילתה כולה היא שם האזור.
 */
export const detectSearchArea = (query, knownCities = []) => {
    if (!query) return null;
    const q = query.trim().toLowerCase();
    if (!q) return null;
    const padded = ' ' + q + ' ';

    const candidates = [...new Set([
        ...REGION_NAMES,
        ...NATIONAL_TERMS,
        ...knownCities.map(c => (c || '').trim()).filter(c => c && c.length >= 3),
    ])].sort((a, b) => b.length - a.length);

    for (const name of candidates) {
        const nl = name.toLowerCase();
        const idxB = padded.indexOf(' ב' + nl + ' ');
        if (idxB >= 0) {
            const essence = (padded.slice(0, idxB) + ' ' + padded.slice(idxB + nl.length + 2))
                .replace(/\s+/g, ' ').trim();
            if (essence) return { location: name, essence };
            return null;
        }
        const idxPlain = padded.indexOf(' ' + nl + ' ');
        if (idxPlain >= 0) {
            const essence = (padded.slice(0, idxPlain) + ' ' + padded.slice(idxPlain + nl.length + 1))
                .replace(/\s+/g, ' ').trim();
            if (essence) return { location: name, essence };
            return null;
        }
    }
    return null;
};