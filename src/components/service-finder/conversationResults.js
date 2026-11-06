// Streamed tool results are abbreviated. Fetch one stored snapshot per completed
// tool-bearing reply, retaining its key while the next user turn is in progress.
export function getCompletedResultKey(messages) {
    let toolIds = [];
    let completedKey = '';
    for (const message of messages) {
        if (message.hidden) continue;
        if (message.role === 'user') toolIds = [];
        if (message.role !== 'assistant') continue;
        if (message.tool_calls?.length) {
            toolIds.push(message.id);
        } else if (message.content?.trim() && toolIds.length) {
            completedKey = [...toolIds, message.id].join(':');
        }
    }
    return completedKey;
}

// Keep live text/order, but restore full tool payloads by message and call identity.
// Later token updates must not replace a hydrated result with its short preview.
export function mergeCompleteToolResults(messages, storedMessages = []) {
    const stored = new Map(storedMessages.map((message) => [message.id, message]));
    return messages.map((message) => {
        const saved = stored.get(message.id);
        if (!message.tool_calls?.length || !saved?.tool_calls?.length) return message;
        return {
            ...message,
            tool_calls: message.tool_calls.map((call, index) => {
                const full = call.id
                    ? saved.tool_calls.find((candidate) => candidate.id === call.id)
                    : saved.tool_calls[index];
                if (!full || full.name !== call.name || !['success', 'completed'].includes(full.status)) return call;
                return { ...call, status: full.status, results: full.results, arguments_string: full.arguments_string };
            }),
        };
    });
}