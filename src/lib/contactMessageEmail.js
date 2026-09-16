// תבנית מייל הודעת לקוח — משמשת הן לשליחה בפועל (אישור/שליחה חוזרת)
// והן לשחזור התצוגה "כפי שנשלח" ביומן התקשורת. מקור אחד לכולם.

export function buildContactMessageEmailHtml({ sender_name, sender_email, message }) {
    return `<div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                    <h2>הודעה חדשה מאת ${sender_name}</h2>
                    <p><strong>מייל השולח:</strong> ${sender_email}</p>
                    <p><strong>תוכן ההודעה:</strong></p>
                    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:12px 0;">${message}</div>
                </div>`;
}