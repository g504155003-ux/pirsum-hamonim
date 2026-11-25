// שחזור מדויק של תצוגת המייל "כפי שנשלח בפועל".
// העתק של תבנית המערכת (base44/shared/emailTemplate.ts) — השליחה בפועל
// (sendEmailViaResend / sendEmailViaGmail) עוטפת תוכן פנימי בתבנית זו,
// ולכן גם התצוגה ביומן התקשורת חייבת להציג את אותה עטיפה.

import { emailShell } from './mchadashEmail';

export function generateEmailTemplate(content, unsubscribeUrl, subject) {
    return emailShell({ title: subject || '', body: content, unsubscribeUrl });
}

export function isFullHtmlDocument(html) {
    return /<!doctype\s+html|<html[\s>]/i.test(html || '');
}

/**
 * משחזר את ה-HTML המלא שנשלח בפועל:
 * מייל שנשמר כמסמך HTML שלם מוצג כמו שהוא;
 * תוכן פנימי בלבד נעטף בתבנית המערכת — בדיוק כמו בשליחה האמיתית.
 */
export function buildSentEmailPreview(html, recipientEmail, subject) {
    if (!html) return null;
    if (isFullHtmlDocument(html)) return html;
    const unsubscribeUrl = `https://pirsum-hamonim.com/unsubscribe?email=${encodeURIComponent(recipientEmail || '')}`;
    return generateEmailTemplate(html, unsubscribeUrl, subject);
}