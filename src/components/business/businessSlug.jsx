/**
 * Generates a clean SEO-friendly slug from a business name.
 * Hebrew characters are kept as-is (they are valid in URLs).
 */
export function createBusinessSlug(id, name) {
    if (!id) return '';
    if (!name) return id;
    const slug = name.trim().replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
    return `${slug}-${id}`;
}

/**
 * Extracts the business ID from a slug (last segment after final dash-id).
 * slug format: "שם-עסק-<id>"
 */
export function extractIdFromSlug(slug) {
    if (!slug) return null;
    // The id is the last hyphen-separated segment (Base44 IDs are alphanumeric)
    const parts = slug.split('-');
    return parts[parts.length - 1] || null;
}

/**
 * Returns the full URL path for a business page.
 */
export function createBusinessUrl(id, name) {
    const slug = createBusinessSlug(id, name);
    return `/Business?slug=${encodeURIComponent(slug)}`;
}