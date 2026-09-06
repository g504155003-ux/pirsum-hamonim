// המרת תוכן מייל קמפיין מטקסט חופשי ל-HTML:
// שורות חדשות (Enter) בטקסט רגיל הופכות ל-<br>, מבלי לפגוע בתוויות HTML קיימות
// (כמו כפתור קישור שהוזן או פלט שיפור AI).
// הפונקציה אידמפוטנטית — הפעלה חוזרת על תוכן שכבר הומר אינה משנה אותו.

// המרת פלט HTML של שיפור AI לכתיבה רגילה: תגיות מוסרות,
// וסופי פסקאות/כותרות/שורות הופכים לשורה חדשה (Enter) — לעריכה נוחה בלוח הכתיבה.
export function campaignHtmlToText(html) {
  if (!html) return html;
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|tr|blockquote)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function campaignBodyToHtml(text) {
  if (!text) return text;
  return text
    .split(/(<[^>]*>)/g)
    .map((part) => {
      if (!part || part.startsWith('<')) return part; // תגית HTML — להשאיר כמו שהיא
      // מקטע רווחים בלבד בין תגיות = ריווח פורמט של קוד HTML — בלי <br> מיותרים
      if (part.trim() === '') return part.replace(/\n/g, '');
      // טקסט רגיל — כל שורה חדשה הופכת לשורה נפרדת
      return part.replace(/\n/g, '<br>');
    })
    .join('');
}