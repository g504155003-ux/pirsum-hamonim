// בונה את המייל שנשלח לבעל העסק עבור הודעת לקוח.
// מקור אחד לאישור המנהל, לשליחה חוזרת ולתצוגה "כפי שנשלח" ביומן התקשורת,
// כדי ששליחה חוזרת תיראה בדיוק כמו השליחה המקורית.

export function buildContactOwnerEmail({ business_name, sender_name, sender_email, message }) {
    const body = (message || '').replace(/\n/g, '<br>');
    return {
        subject: `הודעה חדשה מלקוח פוטנציאלי - ${business_name}`,
        from_name: 'פרסום המונים - הודעת לקוח',
        html: `
                    <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                        <h2 style="color: #0f172a;">קיבלת הודעה חדשה מאתר פרסום המונים</h2>
                        <p>לקוח פוטנציאלי שלח אליך הודעה לגבי העסק שלך: <strong>${business_name}</strong></p>
                        <hr>
                        <p><strong>שם השולח:</strong> ${sender_name}</p>
                        <p><strong>אימייל השולח:</strong> ${sender_email}</p>
                        <p><strong>תוכן ההודעה:</strong></p>
                        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; margin: 15px 0; color: #334155;">
                            ${body}
                        </div>
                        <hr>
                        <p>תוכל להשיב לשולח ישירות במייל: <a href="mailto:${sender_email}" style="color: #0d9488; text-decoration: none;">${sender_email}</a></p>
                        <p style="font-size: 12px; color: #666; margin-top: 20px;">💡 טיפ: לחיצה על "תשובה" תשלח את המייל ישירות ללקוח.</p>
                    </div>
                `,
    };
}

// מעדיף את התוכן שנשמר בפועל בעת השליחה המקורית; עבור רשומות ותיקות בונה אותו מהשדות.
export function resolveContactOwnerEmailContent(record = {}) {
    const built = buildContactOwnerEmail(record);
    return {
        subject: record.sent_subject || built.subject,
        html: record.sent_html || built.html,
        from_name: record.sent_from_name || built.from_name,
        reply_to: record.sender_email,
    };
}

// תאימות לאחור — משמש לתצוגה "כפי שנשלח" של הודעות ותיקות
export function buildContactMessageEmailHtml(record = {}) {
    return resolveContactOwnerEmailContent(record).html;
}