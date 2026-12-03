export const RICH_PREFIX = '<!-- article-rich-v1 -->';
export const isRich = (value) => String(value || '').startsWith(RICH_PREFIX);
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function toEditorHtml(value) {
  const text = String(value || '');
  if (isRich(text)) return text.slice(RICH_PREFIX.length);
  return text.split(/\n{2,}/).filter(b => b.trim()).map(b => {
    if (b.startsWith('## ')) return '<h2>' + escape(b.slice(3)) + '</h2>';
    const lines = b.split('\n');
    if (lines.every(l => /^[-•]\s/.test(l))) return '<ul>' + lines.map(l => '<li>' + escape(l.slice(2)) + '</li>').join('') + '</ul>';
    return '<p>' + escape(b).replace(/\n/g, '<br>') + '</p>';
  }).join('');
}
export function articleText(value) {
  if (!isRich(value)) return String(value || '').trim();
  return new DOMParser().parseFromString(toEditorHtml(value), 'text/html').body.textContent.trim();
}
export const hasArticleContent = (value) => Boolean(articleText(value) || (isRich(value) && /<img\s/i.test(value)));
export function safeUrl(value, image = false) {
  try {
    const u = new URL(value);
    return (image ? u.protocol === 'https:' : ['https:', 'http:', 'mailto:', 'tel:'].includes(u.protocol)) ? u.href : null;
  } catch { return null; }
}
