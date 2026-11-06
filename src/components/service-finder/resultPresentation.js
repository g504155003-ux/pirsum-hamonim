const WORD_NUMBERS = {
    אחד: 1, אחת: 1, שניים: 2, שתיים: 2, שני: 2, שתי: 2,
    שלושה: 3, שלוש: 3, ארבעה: 4, ארבע: 4, חמישה: 5, חמש: 5,
    שישה: 6, שש: 6, שבעה: 7, שבע: 7, שמונה: 8, תשעה: 9, תשע: 9, עשרה: 10, עשר: 10,
};
const NUMBER = `(?:\\d{1,2}|${Object.keys(WORD_NUMBERS).join('|')})`;
const SUBJECT = '(?:עסקים|תוצאות|אפשרויות|המלצות|בעלי\\s+מקצוע|נותני\\s+שירות|צלמים|קבלנים|שיפוצניקים|רואי\\s+חשבון|חשמלאים|אינסטלטורים|קייטרינגים|מעצבות\\s+פאות)';
const COUNT_REQUEST = new RegExp(`(?:^|\\s)(${NUMBER})\\s+${SUBJECT}(?=$|[\\s,.!?])`);
const DIRECT_COUNT = new RegExp(`(?:^|\\s)(?:תן|תני|הצג|הציגי|הראה|תראה|מצא|תמצא|מצאי)(?:\\s+לי)?\\s+(${NUMBER})(?=$|[\\s,.!?])`);

export function parseRequestedCount(text = '') {
    const value = String(text);
    const match = value.match(COUNT_REQUEST) || value.match(DIRECT_COUNT) ||
        value.match(/(?:^|\s)(?:עסק|תוצאה|אפשרות|בעל מקצוע|נותן שירות)\s+(אחד|אחת)(?=$|[\s,.!?])/);
    const count = match ? WORD_NUMBERS[match[1]] || Number(match[1]) : null;
    return count > 0 && count <= 20 ? count : null;
}

// Search introductions/counts come from the loaded cards, never from generated text.
// Explicit profile questions and email actions keep their actual answer.
const EMAIL_ADDRESS = /[^\s@]+@[^\s@]+\.[^\s@]+/;

export function isEmailOfferReply(text = '') {
    const value = String(text).trim();
    return EMAIL_ADDRESS.test(value) ||
        /^(?:כן|בטח|בהחלט|בשמחה|אשמח|מאשר)(?=$|[\s,.!?])/.test(value) ||
        /^(?:לא(?:[,\s]+תודה)?|אין\s+צורך|לא\s+צריך|אולי\s+בהמשך)[\s,.!?]*$/.test(value);
}

export function needsWrittenAnswer(text = '') {
    return EMAIL_ADDRESS.test(text) || /(?:ספר|ספרי|תספר|תספרי|מידע)\s+(?:לי\s+)?(?:על|אודות|של|עוד)|פרטים|פרופיל|(?:מה|מהי|מהם|מהן)\s+(?:הכתובת|שעות|מספר|הטלפון|האתר)|טלפון\s+של|כתובת\s+של|שעות\s+(?:הפתיחה|פתיחה|הפעילות)|מייל|דוא[״"']?ל|אימייל|השוואה|להשוות/.test(text);
}

export function hasFinalAnswer(messages, expectedUserCount = 0) {
    if (messages.filter((message) => message.role === 'user').length < expectedUserCount) return false;
    const lastUserIndex = messages.map((message) => message.role).lastIndexOf('user');
    const last = messages.slice(lastUserIndex + 1).filter((message) => !message.hidden).at(-1);
    return last?.role === 'assistant' && !last.tool_calls?.length &&
        typeof last.content === 'string' && Boolean(last.content.trim());
}