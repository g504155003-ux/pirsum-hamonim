import { parseRequestedCount, needsWrittenAnswer, isEmailOfferReply } from '@/components/service-finder/resultPresentation';
export { parseRequestedCount } from '@/components/service-finder/resultPresentation';

const ID_PATTERN = /["']id["']\s*:\s*["']([A-Za-z0-9_-]{10,})["']/g;
const RUNNING_OR_FAILED = ['pending', 'running', 'in_progress', 'failed', 'error', 'stopped', 'waiting_for_user_input'];
// חיפוש העסקים מתבצע בכלי מנוע החיפוש של האתר; קריאת Business משמשת לפרופיל עסק בודד.
const BUSINESS_TOOL_PATTERN = /^(?:read[_\s]*Business|agentBusinessSearch|agent_business_search)$/i;

function idsFromResult(result) {
    if (typeof result === 'string') {
        try {
            return idsFromResult(JSON.parse(result));
        } catch {
            // Legacy entity tools return Python-style dictionaries, not JSON.
            // Extract IDs only; never evaluate a tool result as executable text.
            return [...result.matchAll(ID_PATTERN)].map((match) => match[1]);
        }
    }
    if (Array.isArray(result)) return result.flatMap(idsFromResult);
    if (!result || typeof result !== 'object' || result.success === false || result.error) return [];
    if (typeof result.id === 'string') return [result.id];
    return ['items', 'data', 'results', 'records', 'businesses', 'output']
        .flatMap((key) => idsFromResult(result[key]));
}

export function extractBusinessIds(message) {
    return [...new Set((message?.tool_calls || []).flatMap((call) => {
        if (!BUSINESS_TOOL_PATTERN.test(call?.name || '') || RUNNING_OR_FAILED.includes(call.status)) return [];
        return idsFromResult(call.results);
    }))];
}

// One result block per turn, from its last nonempty business search.
// Earlier exploratory searches must not leak unrelated candidates into the cards.
export function groupMessagesWithBusinesses(messages) {
    const groups = [];
    let request = '';
    let emailReply = false;
    let turn = [];
    const flushTurn = () => {
        const resultSets = turn.flatMap((message) => (message.tool_calls || []).map((call) =>
            extractBusinessIds({ tool_calls: [call] }))).filter((ids) => ids.length);
        // רק העסקים שהמנוע אימת כרלוונטיים מוצגים — אין השלמה למספר קבוע.
        const businessIds = (resultSets.at(-1) || []).slice(0, parseRequestedCount(request) || 20);
        const lastToolIndex = turn.map((message) => Boolean(message.tool_calls?.length)).lastIndexOf(true);
        const final = turn.slice(lastToolIndex + 1).reverse().find((message) =>
            typeof message.content === 'string' && message.content.trim());
        if (businessIds.length) {
            const offerEmail = !needsWrittenAnswer(request) && !emailReply;
            groups.push({
                message: {
                    ...(final || turn.at(-1)),
                    role: 'assistant',
                    content: offerEmail ? '' : final?.content || '',
                },
                businessIds,
                offerEmail,
            });
        } else if (final) {
            groups.push({ message: final, businessIds: [] });
        }
        turn = [];
    };
    messages.forEach((message) => {
        if (message.hidden) return;
        if (message.role === 'user') {
            flushTurn();
            emailReply = Boolean(groups.at(-1)?.offerEmail) && isEmailOfferReply(message.content);
            request = message.content || '';
            groups.push({ message, businessIds: [] });
        } else if (message.role === 'assistant') {
            turn.push(message);
        }
    });
    flushTurn();
    return groups;
}