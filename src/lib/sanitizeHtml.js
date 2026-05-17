// Sanitizer פשוט ובטוח להצגת HTML ממקור משתמש
// מסיר תגיות מסוכנות (script, iframe, object, embed, link, style, meta, base)
// מסיר event handlers (onclick, onerror, onload וכו')
// מסיר javascript: ו-data: URLs מסוכנים מתוך href/src

const DANGEROUS_TAGS = [
  'script', 'iframe', 'object', 'embed', 'link', 'style',
  'meta', 'base', 'form', 'input', 'button', 'textarea',
  'select', 'option', 'frame', 'frameset', 'applet'
];

export function sanitizeHtml(dirty) {
  if (!dirty || typeof dirty !== 'string') return '';

  // יצירת DOM מבודד לעיבוד (לא מתחבר ל-document)
  const doc = new DOMParser().parseFromString(dirty, 'text/html');

  // הסרת תגיות מסוכנות
  DANGEROUS_TAGS.forEach(tagName => {
    doc.querySelectorAll(tagName).forEach(el => el.remove());
  });

  // עבירה על כל אלמנט והסרת attributes מסוכנים
  const allElements = doc.querySelectorAll('*');
  allElements.forEach(el => {
    // איסוף שמות attributes לפני שינוי
    const attrNames = [...el.attributes].map(a => a.name);
    attrNames.forEach(name => {
      const lower = name.toLowerCase();
      // הסרת כל event handler (on*)
      if (lower.startsWith('on')) {
        el.removeAttribute(name);
        return;
      }
      // בדיקת href/src/action לכתובות מסוכנות
      if (['href', 'src', 'action', 'formaction', 'xlink:href'].includes(lower)) {
        const value = (el.getAttribute(name) || '').trim().toLowerCase();
        if (value.startsWith('javascript:') || value.startsWith('vbscript:') || value.startsWith('data:text/html')) {
          el.removeAttribute(name);
        }
      }
      // הסרת srcdoc (iframe injection)
      if (lower === 'srcdoc') {
        el.removeAttribute(name);
      }
    });
  });

  return doc.body.innerHTML;
}