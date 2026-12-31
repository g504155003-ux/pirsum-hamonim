// מצבי מסירה של הודעות לקוח לבעלי עסקים — טקסטים וסינון משותפים לכל המסכים.

const OUTCOME_MESSAGES = {
    sent: 'ההודעה נשלחה בהצלחה! בעל העסק יחזור אליך בהקדם.',
    awaiting_approval: 'ההודעה התקבלה. היא תועבר לבעל העסק לאחר אישור של צוות האתר.',
    not_delivered: 'ההודעה התקבלה ונשמרה, אך עדיין לא הועברה לבעל העסק. צוות האתר קיבל התראה ויטפל בכך.',
    blocked: 'לא ניתן לשלוח הודעות מכתובת המייל הזו. לבירור אפשר לפנות לצוות האתר דרך עמוד "צור קשר".',
    duplicate: 'ההודעה הזו כבר התקבלה היום, ואין צורך לשלוח אותה שוב.',
};

export const contactOutcomeMessage = (outcome) => OUTCOME_MESSAGES[outcome] || OUTCOME_MESSAGES.sent;

const HOLD_LABELS = {
    daily_limit: 'השולח עבר 10 הודעות היום, נדרש אישור מנהל',
    no_owner_email: 'לא מוגדר מייל לבעל העסק בכרטיס העסק',
    owner_unsubscribed: 'בעל העסק הסיר את עצמו מקבלת מיילים',
    send_failed: 'שליחת המייל נכשלה',
};

export const holdReasonLabel = (reason) => HOLD_LABELS[reason] || 'שגיאה לא ידועה';

export const isAwaitingApproval = (m) => m.status === 'pending' && m.hold_reason === 'daily_limit';
export const isUndelivered = (m) => m.status === 'pending' && m.hold_reason !== 'daily_limit';
export const isUnseen = (m) => !m.admin_seen_at;

/** המספר בתפריט הניהול: מה שעוד לא נצפה, ומה שלא נמסר גם אם נצפה. */
export const countNeedsAttention = (messages) =>
    (messages || []).filter((m) => isUnseen(m) || m.status === 'pending').length;
