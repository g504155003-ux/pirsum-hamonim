// A search handed from the home page into the assistant: its text and the businesses it found.
const KEY = 'service_finder_seed';
const TYPE = 'hero_search';

// every search that ran outside the agent, with the number of agent messages that came before it
export function saveSearches(conversationId, searches) {
    try {
        // Do not persist catalogue content or the agent's generated text.
        const compact = searches.map(({ query, ids, after, display, partial }) => ({query, ids, after, display, partial}));
        const value = JSON.stringify({conversationId, searches: compact});
        sessionStorage.setItem(KEY + ':' + conversationId, value);
        // Preserve the existing last-search handoff when a tab is reopened.
        localStorage.setItem(KEY, value);
    } catch { /* storage may be disabled; the current React state is still usable */ }
}

export function loadSearches(conversationId) {
    try {
        const saved = JSON.parse(sessionStorage.getItem(KEY + ':' + conversationId) || localStorage.getItem(KEY));
        if (saved?.conversationId !== conversationId) return [];
        return saved.searches || [{ query: saved.query, ids: saved.ids, after: 0 }];
    } catch {
        return [];
    }
}

// conversations that went on after the handoff keep the search on their first message
export function findSeed(messages) {
    const first = messages.find((message) => message.role === 'user');
    const data = first?.custom_context?.find((item) => item.type === TYPE)?.data;
    return data?.query && data.ids?.length ? data : null;
}

export function buildSeedContext({ query, ids }, businesses = []) {
    const list = businesses.length
        ? businesses.map((business, index) => `${index + 1}. ${business.name} (id: ${business.id})`).join('\n')
        : ids.join(', ');
    return [{
        type: TYPE,
        message: `לפני ההודעה הזו המשתמש חיפש באתר: "${query}". העסקים האלה כבר מוצגים לו, לפי הסדר:\n${list}\nהמשך את השיחה מהם, ואל תחפש שוב אלא אם הוא מבקש חיפוש אחר.`,
        data: { query, ids },
    }];
}

// words that point back at the businesses already on screen
const FOLLOW_UP_WORDS = new Set([
    'כן', 'לא', 'תודה', 'ראשון', 'הראשון', 'הראשונה', 'השני', 'השניה', 'השנייה', 'השלישי', 'הרביעי', 'החמישי', 'האחרון',
    'שלו', 'שלה', 'שלהם', 'שלהן', 'אותו', 'אותה', 'אותם', 'הזה', 'הזאת', 'האלה',
    'טלפון', 'הטלפון', 'מספר', 'המספר', 'כתובת', 'הכתובת', 'וואטסאפ', 'ווצאפ', 'מייל', 'למייל',
    'פרטים', 'הפרטים', 'פרופיל', 'שעות', 'המלצות', 'ההמלצות', 'איך', 'איפה', 'מתי', 'כמה', 'למה', 'האם',
]);

export function isFollowUp(message, businesses = []) {
    const words = message.split(/[^\p{L}\p{N}'"׳״]+/u).filter(Boolean);
    if (words[0] === 'מה' || words.some((word) => FOLLOW_UP_WORDS.has(word))) return true;
    return businesses.some((business) => business.name && message.includes(business.name));
}
