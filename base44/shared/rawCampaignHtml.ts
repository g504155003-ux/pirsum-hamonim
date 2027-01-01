// קמפיין שהועלה כקובץ HTML מעוצב נשלח בעיצוב שלו, ללא תבנית האתר, ועם קישור הסרה בתחתית.
// זהה ללוגיקה של addUnsubscribeFooter ב-src/lib/campaignHtmlImport.js
export function addUnsubscribeFooter(html: string, url: string): string {
  if (html.includes('[[unsubscribe_url]]')) return html.split('[[unsubscribe_url]]').join(url);
  const footer = `<div dir="rtl" style="padding:18px 12px;text-align:center;font-family:Arial,sans-serif;font-size:13px;color:#64748b;"><a href="${url}" style="color:#475569;text-decoration:underline;">הסרה מרשימת התפוצה</a></div>`;
  const end = html.toLowerCase().lastIndexOf('</body>');
  return end === -1 ? html + footer : html.slice(0, end) + footer + html.slice(end);
}

// תוכן ה-body בלבד, לשמירה ביומן: כך העיצוב הכללי של המייל לא ישפיע על מסך הניהול
export function bodyOnly(html: string): string {
  const match = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  return match ? match[1] : html;
}
