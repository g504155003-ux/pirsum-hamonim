// חילוץ מזהי עסקים מתוצאות קריאות הכלים של הסוכן (read_Business)
const ID_PATTERN = /["']id["']\s*:\s*["']([A-Za-z0-9_-]{10,})["']/g;

const WORD_NUMBERS = {
    אחד: 1, אחת: 1,
    שניים: 2, שתיים: 2, שני: 2, שתי: 2,
    שלושה: 3, שלוש: 3,
    ארבעה: 4, ארבע: 4,
    חמישה: 5, חמש: 5,
    שישה: 6, שש: 6,
    שבעה: 7, שבע: 7,
    שמונה: 8,
    תשעה: 9, תשע: 9,
    עשרה: 10, עשר: 10,
};

// מספר העסקים שהמשתמש ביקש במפורש ("4 עסקים", "שלושה בעלי מקצוע")
export function parseRequestedCount(text = '') {
    const asDigits = String(text).match(/(?:^|\s)(\d{1,2})(?:\s|$)/);
    if (asDigits) {
        const n = Number(asDigits[1]);
        if (n > 0 && n <= 20) return n;
    }
    const asWord = String(text).match(/(אחד|אחת|שניים|שתיים|שני|שתי|שלושה|שלוש|ארבעה|ארבע|חמישה|חמש|שישה|שש|שבעה|שבע|שמונה|תשעה|תשע|עשרה|עשר)/);
    return asWord ? WORD_NUMBERS[asWord[1]] || null : null;
}

export function extractBusinessIds(message) {
    const ids = [];
    (message?.tool_calls || []).forEach((call) => {
        const name = String(call?.name || '');
        if (!/read.*Business/i.test(name)) return;
        const results = typeof call.results === 'string' ? call.results : '';
        if (!results) return;
        const re = new RegExp(ID_PATTERN.source, 'g');
        let match;
        while ((match = re.exec(results)) !== null) ids.push(match[1]);
    });
    return [...new Set(ids)];
}

// חיבור הודעות עזר ללא טקסט (קריאות כלים) אל תשובת הטקסט שאחריהן,
// כדי שהכרטיסיות יוצגו מתחת לתשובת הסוכן ולא לפנייה.
// מספר הכרטיסיות מוגבל למספר שהמשתמש ביקש, כדי שיתאים לסיכום.
export function groupMessagesWithBusinesses(messages) {
    const groups = [];
    let pending = [];
    let requestedCount = null;

    messages.forEach((message) => {
        if (message.role === 'user') {
            pending = [];
            requestedCount = parseRequestedCount(message.content);
            groups.push({ message, businessIds: [] });
            return;
        }

        const ids = extractBusinessIds(message);
        if (ids.length) pending.push(...ids);

        const hasText = (message.content || '').trim().length > 0;
        if (!hasText) return;

        const limit = requestedCount || 6;
        groups.push({ message, businessIds: [...new Set(pending)].slice(0, limit) });
        pending = [];
    });

    return groups;
}