// חילוץ מזהי עסקים מתוצאות קריאות הכלים של הסוכן (read_Business)
const ID_PATTERN = /["']id["']\s*:\s*["']([A-Za-z0-9_-]{10,})["']/g;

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

// מחבר הודעות עזר ללא טקסט (קריאות כלים) אל תשובת הטקסט שאחריהן,
// כדי שהכרטיסיות יוצגו מתחת לתשובת הסוכן ולא לפנייה.
export function groupMessagesWithBusinesses(messages) {
    const groups = [];
    let pending = [];

    messages.forEach((message) => {
        if (message.role === 'user') {
            pending = [];
            groups.push({ message, businessIds: [] });
            return;
        }

        const ids = extractBusinessIds(message);
        if (ids.length) pending.push(...ids);

        const hasText = (message.content || '').trim().length > 0;
        if (!hasText) return;

        groups.push({ message, businessIds: [...new Set(pending)].slice(0, 8) });
        pending = [];
    });

    return groups;
}