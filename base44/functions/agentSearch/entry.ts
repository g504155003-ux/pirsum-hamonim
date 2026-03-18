import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const { messages } = await req.json();

        if (!messages || !Array.isArray(messages) || messages.length === 0) {
            return Response.json({ error: "Messages array is required" }, { status: 400 });
        }

        const lastUserMessage = messages[messages.length - 1].content;

        // Build a combined search query from the last few messages to preserve context
        const recentMessages = messages.slice(-6);
        const userMessages = recentMessages.filter(m => m.role === 'user').map(m => m.content);
        const combinedQuery = userMessages.join(' ');

        // 1. Search for relevant businesses using smartSearch (using combined context)
        const searchResponse = await base44.functions.invoke('smartSearch', { query: combinedQuery });
        const searchResults = searchResponse.data?.results || [];

        // 2. Format context from search results
        let businessesContext = "";
        if (searchResults.length > 0) {
            businessesContext = "Found the following relevant businesses (showing top 30 out of " + searchResults.length + "):\n\n";
            searchResults.slice(0, 30).forEach((b, i) => {
                businessesContext += `${i + 1}. **${b.name}**\n`;
                businessesContext += `   Description: ${b.description || 'N/A'}\n`;
                businessesContext += `   Categories: ${b.categories?.join(', ') || 'N/A'}\n`;
                businessesContext += `   Location: ${b.locations?.join(', ') || 'N/A'}\n`;
                businessesContext += `   Phone: ${b.phone_numbers?.map(p => p.number).join(', ') || 'N/A'}\n`;
                businessesContext += `   ID: ${b.id}\n\n`;
            });
        } else {
            businessesContext = "No specific businesses found matching the query directly in the index.\n";
        }

        // 3. Construct Prompt
        // Include full conversation history so the LLM has full context
        const historyText = messages.slice(-8, -1).map(m => `${m.role === 'user' ? 'משתמש' : 'עוזר'}: ${m.content}`).join('\n');

        const prompt = `
            You are a helpful and knowledgeable AI assistant for "Pirsum Hamonim" - a business directory in the Orthodox Jewish community in Israel.
            
            PREVIOUS CONVERSATION HISTORY:
            ${historyText}
            
            Current User Message: "${lastUserMessage}"
            
            CONTEXT FROM DATABASE (Search Results based on full conversation):
            ${businessesContext}
            
            INSTRUCTIONS (Follow these steps in order):
            
            1. **READ THE FULL CONVERSATION HISTORY FIRST** - Always consider what was said in previous messages.
               - If the user previously mentioned a service/category and now gives a location, combine them.
               - If the user previously mentioned a location and now gives a service, combine them.
               - NEVER forget previous context from the conversation.
            
            2. **AMBIGUITY CHECK**: 
               - After reading the full conversation, do you have BOTH a service/category AND a location?
               - If BOTH are known (from any point in the conversation) -> proceed to show results.
               - If STILL missing a key detail -> ask ONE specific clarifying question about what's missing.
               - **SET 'should_show_results' TO FALSE only if still missing essential info.**

            3. **Show Results**:
               - If you have enough context -> Use the "CONTEXT FROM DATABASE" to recommend specific businesses.
               - Mention their names and why they fit. Set 'should_show_results' to true.
               - If context is empty or irrelevant -> Apologize politely and say you couldn't find matches. Set 'should_show_results' to false.

            4. **General Rules**:
              - Be friendly, professional, and concise.
              - Reply in HEBREW (unless the user asks in English).
              - Do not invent businesses that are not in the context.
              - NEVER include business IDs in your response text. IDs are for internal use only.
              - Do NOT write things like "ID: abc123" in your response - just mention the business name and relevant details.
        `;

        // 4. Call LLM
        const llmRes = await base44.integrations.Core.InvokeLLM({
            prompt: prompt,
            response_json_schema: {
                type: "object",
                properties: {
                    content: { type: "string", description: "The response message to the user" },
                    should_show_results: { type: "boolean", description: "True if you are recommending specific businesses, False if you are asking a clarifying question" },
                    recommended_business_ids: { type: "array", items: { type: "string" }, description: "List of ALL business IDs from the context that are relevant - include ALL matches, not just a few" },
                    follow_up_suggestions: { type: "array", items: { type: "string" }, description: "2-3 short follow-up questions the user might want to ask next, in Hebrew. E.g. ['מה השעות שלהם?', 'יש כאלה גם בחיפה?']" }
                },
                required: ["content", "should_show_results"]
            }
        });

        // 5. Filter businesses based on LLM's chosen IDs (or return all results if no IDs provided)
        let relatedBusinesses = [];
        if (llmRes.should_show_results) {
            if (llmRes.recommended_business_ids && llmRes.recommended_business_ids.length > 0) {
                const businessMap = new Map(searchResults.map(b => [b.id, b]));
                relatedBusinesses = llmRes.recommended_business_ids
                    .map(id => businessMap.get(id))
                    .filter(Boolean);
                // If LLM returned less than what's in search results, supplement with all results
                if (relatedBusinesses.length < searchResults.length) {
                    const chosenIds = new Set(relatedBusinesses.map(b => b.id));
                    const remaining = searchResults.filter(b => !chosenIds.has(b.id));
                    relatedBusinesses = [...relatedBusinesses, ...remaining];
                }
            } else {
                relatedBusinesses = searchResults;
            }
        }

        // 5. Return response
        return Response.json({ 
            role: "assistant", 
            content: llmRes.content,
            related_businesses: relatedBusinesses,
            follow_up_suggestions: llmRes.follow_up_suggestions || []
        });

    } catch (error) {
        console.error('Agent search error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});