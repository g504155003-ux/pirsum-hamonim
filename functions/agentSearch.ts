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
            businessesContext = "Found the following relevant businesses (showing top 15 out of " + searchResults.length + "):\n\n";
            searchResults.slice(0, 15).forEach((b, i) => { // Increased to 15 for context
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
        `;

        // 4. Call LLM
        const llmRes = await base44.integrations.Core.InvokeLLM({
            prompt: prompt,
            response_json_schema: {
                type: "object",
                properties: {
                    content: { type: "string", description: "The response message to the user" },
                    should_show_results: { type: "boolean", description: "True if you are recommending specific businesses, False if you are asking a clarifying question" }
                },
                required: ["content", "should_show_results"]
            }
        });

        // 5. Return response
        return Response.json({ 
            role: "assistant", 
            content: llmRes.content,
            related_businesses: llmRes.should_show_results ? searchResults : []
        });

    } catch (error) {
        console.error('Agent search error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});