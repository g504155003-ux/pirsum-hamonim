// A search handed from the home page into the assistant: its text and the businesses it found.
const KEY = 'service_finder_seed';
const TYPE = 'hero_search';

// every search that ran outside the agent, with the number of agent messages that came before it
export function saveSearches(conversationId, searches) {
    localStorage.setItem(KEY, JSON.stringify({ conversationId, searches }));
}

export function loadSearches(conversationId) {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY));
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
