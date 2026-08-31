/**
 * עזרי slug משותפים לדפי נחיתה — משמשים את פונקציית ה-sitemap ופונקציית ה-HTML השרתי.
 */

export function makeBusinessSlug(id, name) {
  if (!id) return '';
  const shortId = id.slice(0, 8);
  if (!name) return shortId;
  const cleanName = name.trim().replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
  return `${cleanName}-${shortId}`;
}

export function makeLandingPageSlug(pageName, landingPageId) {
  if (!landingPageId) return '';
  const baseName = (pageName || 'דף נחיתה').trim() || 'דף נחיתה';
  const cleanName = baseName.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
  return `${cleanName}-${landingPageId}`;
}

export function extractLandingPageIdFromSlug(slug) {
  if (!slug) return null;
  const decoded = decodeURIComponent(slug);
  const parts = decoded.split('-');
  const last = parts[parts.length - 1];
  if (/^[a-f0-9]{24}$/i.test(last)) return last;
  if (/^[a-f0-9]{24}$/i.test(decoded)) return decoded;
  return null;
}