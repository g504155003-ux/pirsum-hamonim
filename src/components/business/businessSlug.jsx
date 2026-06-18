/**
 * businessSlug.js
 *
 * URL format: /b/שם-עסק-XXXXXXXX
 * where XXXXXXXX = first 8 chars of the business ID (unique enough, clean-looking)
 *
 * Example: /b/יופי-של-שיפוץ-69e229ab
 */

/**
 * Creates a clean SEO-friendly slug: name-shortId
 */
export function createBusinessSlug(id, name) {
    if (!id) return '';
    const shortId = id.slice(0, 8);
    if (!name) return shortId;
    const cleanName = name.trim().replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
    return `${cleanName}-${shortId}`;
}

/**
 * Extracts the business short-id from the slug (last hyphen segment, 6 chars).
 * Then looks up the full ID from DB.
 */
export function extractShortIdFromSlug(slug) {
    if (!slug) return null;
    const decoded = decodeURIComponent(slug);
    const parts = decoded.split('-');
    const last = parts[parts.length - 1];
    // short ID is 8 lowercase hex chars (or legacy 6 chars)
    if (last && /^[a-f0-9]{8}$/i.test(last)) return last;
    if (last && /^[a-f0-9]{6}$/i.test(last)) return last; // legacy support
    return null;
}

/**
 * Legacy: extracts a full 24-char Base44 ID from old slug formats.
 * Old format 1: "name-FULLID24chars"  (last segment)
 * Old format 2: used as query param ?id=FULLID  or ?slug=name-FULLID
 */
export function extractLegacyId(slugOrId) {
    if (!slugOrId) return null;
    // Direct full ID
    if (/^[a-f0-9]{24}$/i.test(slugOrId)) return slugOrId;
    // Slug ending in full ID
    const parts = slugOrId.split('-');
    const last = parts[parts.length - 1];
    if (/^[a-f0-9]{24}$/i.test(last)) return last;
    return null;
}

/**
 * Returns the full clean URL path for a business page.
 * Format: /b/שם-עסק-XXXXXX
 */
export function createBusinessUrl(id, name) {
    const slug = createBusinessSlug(id, name);
    return `/b/${encodeURIComponent(slug)}`;
}