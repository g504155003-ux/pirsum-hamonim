import { escapeHtml } from './escapeHtml.ts';

/**
 * הודעות לקוח לבעלי עסקים — מקור אחד לשליחה לבעל העסק, להתראת המנהלים ולאישור לשולח.
 * משמש את submitPublicBusinessAction (שליחה מיידית) ואת deliverContactMessage (אישור / שליחה חוזרת של מנהל).
 */
const APP_URL = 'https://pirsum-hamonim.com';
const ADMIN_MESSAGES_URL = `${APP_URL}/Admin?section=contact-messages`;
const FALLBACK_ADMIN_EMAILS = ['g504155003@gmail.com', 'chevije.ga@gmail.com'];

/** מספר ההודעות ביום שנשלחות מיד מאותו שולח. מעבר לכך נדרש אישור מנהל. */
export const DAILY_SENDER_LIMIT = 10;

/** הסיבות לכך שהודעה לא הגיעה לבעל העסק. */
export const HOLD = {
    DAILY_LIMIT: 'daily_limit',
    NO_OWNER_EMAIL: 'no_owner_email',
    OWNER_UNSUBSCRIBED: 'owner_unsubscribed',
    SEND_FAILED: 'send_failed',
} as const;

const HOLD_TEXT: Record<string, string> = {
    daily_limit: `השולח עבר ${DAILY_SENDER_LIMIT} הודעות היום`,
    no_owner_email: 'לא מוגדר מייל לבעל העסק',
    owner_unsubscribed: 'בעל העסק הסיר את עצמו מקבלת מיילים',
    send_failed: 'שליחת המייל נכשלה',
};

/** תחילת היום הנוכחי לפי שעון ישראל, כ-ISO ב-UTC. */
export function israelDayStartIso(now = new Date()): string {
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Jerusalem', hourCycle: 'h23',
            year: 'numeric', month: 'numeric', day: 'numeric',
            hour: 'numeric', minute: 'numeric', second: 'numeric',
        }).formatToParts(now).map((p) => [p.type, Number(p.value)])
    );
    const nowMs = Math.floor(now.getTime() / 1000) * 1000;
    const offsetAt = (ms: number) => {
        const q = Object.fromEntries(
            new Intl.DateTimeFormat('en-US', {
                timeZone: 'Asia/Jerusalem', hourCycle: 'h23',
                year: 'numeric', month: 'numeric', day: 'numeric',
                hour: 'numeric', minute: 'numeric', second: 'numeric',
            }).formatToParts(new Date(ms)).map((p) => [p.type, Number(p.value)])
        );
        return Date.UTC(q.year, q.month - 1, q.day, q.hour, q.minute, q.second) - ms;
    };
    const midnightAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day);
    // ההיסט נמדד בחצות עצמה, כדי שיום של מעבר שעון יחושב נכון
    const guess = midnightAsUtc - offsetAt(nowMs);
    return new Date(midnightAsUtc - offsetAt(guess)).toISOString();
}

export function asList(res: any): any[] {
    return Array.isArray(res) ? res : (res?.items || []);
}

/** מאתר את מייל בעל העסק: owner_email, ואם חסר — מייל יוצר העסק. */
export async function resolveOwnerEmail(base44: any, business: any): Promise<string> {
    const direct = String(business?.owner_email || '').trim();
    if (direct) return direct;
    const creatorId = business?.created_by_id || business?.created_by;
    if (!creatorId) return '';
    const creator = await base44.asServiceRole.entities.User.filter({ id: creatorId }).catch(() => []);
    return String(asList(creator)[0]?.email || '').trim();
}

function buildOwnerEmail(record: any) {
    const name = escapeHtml(record.sender_name);
    const email = escapeHtml(record.sender_email);
    const body = escapeHtml(record.message).replace(/\n/g, '<br>');
    const business = escapeHtml(record.business_name);
    return {
        subject: `הודעה חדשה מלקוח פוטנציאלי - ${record.business_name}`,
        from_name: 'פרסום המונים - הודעת לקוח',
        html: `
            <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
                <h2 style="color: #0f172a;">קיבלת הודעה חדשה מאתר פרסום המונים</h2>
                <p>לקוח פוטנציאלי שלח אליך הודעה לגבי העסק שלך: <strong>${business}</strong></p>
                <hr>
                <p><strong>שם השולח:</strong> ${name}</p>
                <p><strong>אימייל השולח:</strong> ${email}</p>
                <p><strong>תוכן ההודעה:</strong></p>
                <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; margin: 15px 0; color: #334155;">
                    ${body}
                </div>
                <hr>
                <p>תוכל להשיב לשולח ישירות במייל: <a href="mailto:${email}" style="color: #0d9488; text-decoration: none;">${email}</a></p>
                <p style="font-size: 12px; color: #666; margin-top: 20px;">💡 טיפ: לחיצה על "תשובה" תשלח את המייל ישירות ללקוח.</p>
            </div>`,
    };
}

async function sendEmail(base44: any, payload: any): Promise<{ ok: boolean; status: string; error: string }> {
    try {
        const res = await base44.asServiceRole.functions.invoke('sendEmailViaResend', payload);
        const data = res?.data || res;
        return { ok: data?.success === true, status: String(data?.status || ''), error: String(data?.error || '') };
    } catch (err: any) {
        return { ok: false, status: 'error', error: String(err?.message || err) };
    }
}

/** שולח את ההודעה לבעל העסק ומעדכן את הרשומה. extra — שדות נוספים לעדכון (למשל סימון "נצפה"). */
export async function deliverToOwner(base44: any, record: any, ownerEmail: string, extra: any = {}) {
    let holdReason: string | null = null;
    let error = '';
    let update: any;

    if (!ownerEmail) {
        holdReason = HOLD.NO_OWNER_EMAIL;
    } else {
        const mail = buildOwnerEmail(record);
        const sent = await sendEmail(base44, {
            to: ownerEmail,
            ...mail,
            reply_to: record.sender_email,
            business_id: record.business_id,
            business_name: record.business_name,
            email_type: 'message',
        });
        if (sent.ok) {
            update = {
                status: 'approved',
                approved_date: new Date().toISOString(),
                business_owner_email: ownerEmail,
                hold_reason: null,
                sent_subject: mail.subject,
                sent_html: mail.html,
                sent_from_name: mail.from_name,
            };
        } else {
            holdReason = sent.status === 'unsubscribed' ? HOLD.OWNER_UNSUBSCRIBED : HOLD.SEND_FAILED;
            error = sent.error;
            console.error('Contact message not delivered:', record.id, sent.status, sent.error);
        }
    }

    // הודעה שכבר נמסרה בעבר לא חוזרת ל"לא נמסרה" אם שליחה חוזרת נכשלה
    if (!update) update = record.status === 'approved' ? {} : { status: 'pending', hold_reason: holdReason };
    const patch = { ...update, ...extra };
    if (Object.keys(patch).length > 0) {
        await base44.asServiceRole.entities.ContactMessage.update(record.id, patch);
    }
    return { delivered: holdReason === null, holdReason, error };
}

/** התראה למנהלים המוגדרים ב"נמענים להתראות מנהל", עם פרטי ההודעה ומצב המסירה. */
export async function notifyAdmins(base44: any, record: any, holdReason: string | null) {
    const recs = await base44.asServiceRole.entities.AdminNotificationRecipient.filter({}).catch(() => []);
    let recipients = asList(recs)
        .filter((r) => r.is_active !== false && r.email)
        .map((r) => String(r.email).trim())
        .filter(Boolean);
    if (recipients.length === 0) recipients = FALLBACK_ADMIN_EMAILS;

    const name = escapeHtml(record.sender_name);
    const email = escapeHtml(record.sender_email);
    const business = escapeHtml(record.business_name);
    const body = escapeHtml(record.message).replace(/\n/g, '<br>');

    let title = 'נשלחה הודעה לבעל העסק';
    let subject = `נשלחה הודעה לעסק "${record.business_name}" מאת ${record.sender_name}`;
    let state = '✔ ההודעה הועברה לבעל העסק. אין צורך באישור.';
    let colors = 'background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;';
    let button = 'צפייה בהודעות';

    if (holdReason === HOLD.DAILY_LIMIT) {
        title = 'הודעה ממתינה לאישורך';
        subject = `לאישורך: הודעה לעסק "${record.business_name}" מאת ${record.sender_name}`;
        state = `ההודעה לא נשלחה לבעל העסק. ${HOLD_TEXT.daily_limit}, ולכן נדרש אישור מנהל.`;
        colors = 'background:#fffbeb;border:1px solid #fcd34d;color:#92400e;';
        button = 'לאישור או דחייה';
    } else if (holdReason) {
        title = 'הודעה לא נמסרה לבעל העסק';
        subject = `לא נמסרה: הודעה לעסק "${record.business_name}" מאת ${record.sender_name}`;
        state = `ההודעה לא הגיעה לבעל העסק, נדרש טיפול. הסיבה: ${HOLD_TEXT[holdReason] || holdReason}.`;
        colors = 'background:#fef2f2;border:1px solid #fca5a5;color:#991b1b;';
        button = 'לטיפול בהודעה';
    }

    const html = `
        <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.6;">
            <h2>${title}</h2>
            <p style="${colors}padding:12px;border-radius:8px;"><strong>${state}</strong></p>
            <p><strong>מאת:</strong> ${name} (${email})</p>
            <p><strong>אל עסק:</strong> ${business}</p>
            <p><strong>תוכן ההודעה:</strong></p>
            <p style="background-color: #f3f4f6; padding: 10px; border-radius: 5px;">${body}</p>
            <p><a href="${ADMIN_MESSAGES_URL}" style="background-color: #0d9488; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">${button}</a></p>
        </div>`;

    await Promise.allSettled(recipients.map((to) => sendEmail(base44, {
        to,
        subject: subject.replace(/[\r\n]+/g, ' '),
        html,
        from_name: 'מערכת התראות',
        reply_to: record.sender_email,
    })));
}

/**
 * אישור לשולח שההודעה הועברה.
 * בכוונה ללא כתובת בעל העסק וללא תוכן ההודעה: כתובת השולח אינה מאומתת,
 * ואסור שהטופס ישמש לשליחת טקסט חופשי לכתובת של אדם אחר.
 */
export async function confirmToSender(base44: any, record: any) {
    const business = escapeHtml(record.business_name);
    await sendEmail(base44, {
        to: record.sender_email,
        subject: `ההודעה ששלחת לעסק "${record.business_name}" הועברה לבעל העסק ✔`,
        from_name: 'פרסום המונים',
        html: `
            <div dir="rtl" style="font-family: Arial, sans-serif; text-align: right; line-height: 1.7; color: #334155;">
                <h2 style="color: #0f172a;">שלום,</h2>
                <p>ההודעה ששלחת דרך אתר <strong>פרסום המונים</strong> הועברה לבעל העסק <strong>${business}</strong>.</p>
                <p>המענה יגיע ישירות מבעל העסק לכתובת המייל הזו.</p>
                <p style="font-size: 12px; color: #666; margin-top: 20px;">לא שלחת הודעה? אפשר להתעלם מהמייל הזה.</p>
            </div>`,
    });
}
