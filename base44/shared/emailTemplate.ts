// תבנית המייל המשותפת — משמשת גם לשליחה דרך Resend וגם דרך Gmail האישי
export const COLORS = {
    primary: "#11457a",
    accent: "#11457a",
    accentHover: "#0b3560",
    bg: "#fffbeb",
    card: "#ffffff",
    text: "#334155",
    warning: "#f59e0b",
    danger: "#ef4444",
    gold: "#fbbf24"
};

export const STYLES = {
    container: `max-width: 600px; margin: 0 auto; background-color: ${COLORS.card}; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); font-family: 'Heebo', 'Assistant', Arial, sans-serif;`,
    header: `background: #fbc403; padding: 28px 20px; text-align: center;`,
    logo: `color: #11457a; font-size: 30px; font-weight: 900; text-decoration: none; letter-spacing: 0.5px; font-family: 'Assistant','Heebo',Arial,sans-serif;`,
    body: `padding: 40px 30px; text-align: right; direction: rtl; color: ${COLORS.text}; font-size: 16px; line-height: 1.6;`,
    footer: `background-color: ${COLORS.bg}; padding: 20px; text-align: center; font-size: 13px; color: #94a3b8; border-top: 1px solid #e2e8f0;`,
    unsubscribe: `color: ${COLORS.accent}; text-decoration: none; font-weight: 600;`
};

/**
 * חתימת מערכת קבועה "נערך על ידי מערכת מ׳חדש" — מוזרקת אוטומטית
 * בתחתית כל מייל הנשלח דרך מעצב המיילים. אינה ניתנת להסרה ע"י המשתמש
 * (מוזרקת בצד השרת, לא חלק מהעיצוב הנערך). הקישור נעטף במעקב הקליקים.
 */
export function brandSignatureLine(): string {
    return `<div style="margin-top:24px;padding:16px 12px 10px;border-top:1px solid #e2e8f0;background:#f8fafc;text-align:center;font-family:'Assistant','Heebo',Arial,sans-serif;"><p style="margin:0;font-size:12px;color:#94a3b8;direction:rtl;line-height:1.6;">נערך ועוצב במערכת <a href="https://pirsum-hamonim.com" target="_blank" rel="noopener noreferrer" style="color:#11457a;font-weight:700;text-decoration:none;">מ׳חדש</a></p></div>`;
}

/**
 * יוצר את גוף המייל המעוצב.
 * includeUnsubscribe=false — משמש בשליחה דרך Gmail האישי (ללא שורת הסרה מרשימת התפוצה).
 */
export function generateEmailTemplate(
    content: string,
    unsubscribeUrl: string,
    subject: string,
    hideAutomatedMessage?: boolean,
    includeUnsubscribe: boolean = true
) {
    return `
<!DOCTYPE html>
<html dir="rtl" lang="he">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${subject}</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Assistant:wght@400;600;700;800&family=Heebo:wght@400;500;700;900&display=swap');
        body { margin: 0; padding: 0; background-color: #fffbeb; font-family: 'Heebo', 'Assistant', Arial, sans-serif; }
        div, p, a, h1, h2, h3, h4, h5, h6, span { font-family: 'Heebo', 'Assistant', Arial, sans-serif; }
        a:hover { opacity: 0.9; }
    </style>
</head>
<body style="margin: 0; padding: 20px; background-color: #fffbeb; font-family: 'Heebo', 'Assistant', Arial, sans-serif;">
    <div style="${STYLES.container}">
        <div style="${STYLES.header}">
            <div style="font-size:30px;font-weight:900;color:#11457a;letter-spacing:0.5px;font-family:'Assistant','Heebo',Arial,sans-serif;">מ׳חדש<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#4fbf26;margin-right:3px;vertical-align:top;"></span></div>
            <div style="color: #11457a; font-size: 14px; margin-top: 8px; letter-spacing: 0.5px;">פלטפורמת פרסום וגילוי עסקים לציבור החרדי</div>
        </div>
        
        <div style="${STYLES.body}">
            ${content}
        </div>
        
        <div style="${STYLES.footer}">
            ${!hideAutomatedMessage ? `<p style="margin: 0;">הודעה זו נשלחה ממערכת מ׳חדש</p>` : ''}
            ${includeUnsubscribe ? `<p style="margin: 10px 0;">
                <a href="${unsubscribeUrl}" style="${STYLES.unsubscribe}">הסרה מרשימת התפוצה</a>
            </p>` : ''}
            <p style="margin: 5px 0 0 0;">© ${new Date().getFullYear()} מ׳חדש · כל הזכויות שמורות</p>
        </div>
    </div>
</body>
</html>
    `;
}