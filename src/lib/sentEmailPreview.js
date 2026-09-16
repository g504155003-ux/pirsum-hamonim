// שחזור מדויק של תצוגת המייל "כפי שנשלח בפועל".
// העתק של תבנית המערכת (base44/shared/emailTemplate.ts) — השליחה בפועל
// (sendEmailViaResend / sendEmailViaGmail) עוטפת תוכן פנימי בתבנית זו,
// ולכן גם התצוגה ביומן התקשורת חייבת להציג את אותה עטיפה.

const COLORS = {
    primary: "#0f172a",
    accent: "#14b8a6",
    bg: "#f8fafc",
    card: "#ffffff",
    text: "#334155",
};

const STYLES = {
    container: `max-width: 600px; margin: 0 auto; background-color: ${COLORS.card}; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); font-family: 'Heebo', 'Assistant', Arial, sans-serif;`,
    header: `background: linear-gradient(to bottom right, #1a1a1a, #000000); padding: 30px 20px; text-align: center;`,
    logo: `color: white; font-size: 24px; font-weight: 800; text-decoration: none; letter-spacing: 1px;`,
    body: `padding: 40px 30px; text-align: right; direction: rtl; color: ${COLORS.text}; font-size: 16px; line-height: 1.6;`,
    footer: `background-color: ${COLORS.bg}; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;`,
    unsubscribe: `color: ${COLORS.accent}; text-decoration: none; font-weight: 600;`
};

export function generateEmailTemplate(content, unsubscribeUrl, subject) {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="he">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${subject || ''}</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Assistant:wght@400;600;700;800&family=Heebo:wght@400;500;700;900&display=swap');
        body { margin: 0; padding: 0; background-color: #f1f5f9; font-family: 'Heebo', 'Assistant', Arial, sans-serif; }
        div, p, a, h1, h2, h3, h4, h5, h6, span { font-family: 'Heebo', 'Assistant', Arial, sans-serif; }
        a:hover { opacity: 0.9; }
    </style>
</head>
<body style="margin: 0; padding: 20px; background-color: #f1f5f9; font-family: 'Heebo', 'Assistant', Arial, sans-serif;">
    <div style="${STYLES.container}">
        <div style="${STYLES.header}">
            <div style="${STYLES.logo}">פרסום המונים</div>
            <div style="color: #cbd5e1; font-size: 14px; margin-top: 8px; letter-spacing: 0.5px;">אתר לפרסום עסקים ובעלי מקצוע למגזר החרדי</div>
        </div>

        <div style="${STYLES.body}">
            ${content}
        </div>

        <div style="${STYLES.footer}">
            <p style="margin: 0;">הודעה זו נשלחה ממערכת פרסום המונים</p>
            <p style="margin: 10px 0;">
                <a href="${unsubscribeUrl}" style="${STYLES.unsubscribe}">הסרה מרשימת התפוצה</a>
            </p>
            <p style="margin: 5px 0 0 0;">© ${new Date().getFullYear()} כל הזכויות שמורות לקהילת העסקים</p>
        </div>
    </div>
</body>
</html>
    `;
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