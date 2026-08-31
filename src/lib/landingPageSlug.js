import { createBusinessSlug } from '@/components/business/businessSlug';

/**
 * יוצר slug ייחודי לדף נחיתה מתוך שם הדף + המזהה המלא.
 * פורמט: <שם-מנוקה>-<מזהה-מלא-24>
 * המזהה המלא בסוף מבטיח ייחודיות ומאפשר זיהוי מהיר.
 */
export function createLandingPageSlug(pageName, landingPageId) {
    if (!landingPageId) return '';
    const baseName = (pageName || 'דף נחיתה').trim() || 'דף נחיתה';
    const cleanName = baseName.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
    return `${cleanName}-${landingPageId}`;
}

/**
 * מחלץ את מזהה דף הנחיתה המלא מתוך slug (הפלח האחרון, 24 תווי hex).
 */
export function extractLandingPageIdFromSlug(slug) {
    if (!slug) return null;
    const decoded = decodeURIComponent(slug);
    const parts = decoded.split('-');
    const last = parts[parts.length - 1];
    if (/^[a-f0-9]{24}$/i.test(last)) return last;
    if (/^[a-f0-9]{24}$/i.test(decoded)) return decoded;
    return null;
}

/**
 * בונה את הנתיב הידידותי ל-SEO: /lp/<businessSlug>/<pageSlug>
 */
export function createLandingPageUrl(business, pageName, landingPageId) {
    const businessSlug = createBusinessSlug(business?.id, business?.name);
    const pageSlug = createLandingPageSlug(pageName, landingPageId);
    return `/lp/${encodeURIComponent(businessSlug)}/${encodeURIComponent(pageSlug)}`;
}

/**
 * בונה את ה-URL המלא עם מקור האתר לשיתוף/מייל/WhatsApp.
 */
export function createLandingPageFullUrl(business, pageName, landingPageId) {
    return `${window.location.origin}${createLandingPageUrl(business, pageName, landingPageId)}`;
}