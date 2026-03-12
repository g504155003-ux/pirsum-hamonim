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
        // We'll include the conversation history in a simplified format
        const historyText = messages.slice(-6, -1).map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n');

        const prompt = `
            You are a helpful and knowledgeable AI assistant for "Pirsum Hamonim" - a business directory in the Orthodox Jewish community in Israel.
            
            Current User Question: "${lastUserMessage}"
            
            CONTEXT FROM DATABASE (Search Results):
            ${businessesContext}
            
            PREVIOUS CONVERSATION:
            ${historyText}
            
            INSTRUCTIONS (Follow these steps in order):
            
            1. **CRITICAL FIRST STEP - AMBIGUITY CHECK**: 
               - Does the user's request lack a LOCATION or SPECIFIC SERVICE details? (e.g., User says just "plumber", "food", "lawyer", "I need a job").
               - OR is the request too broad to give a good recommendation?
               - IF YES: You **MUST** ask a clarifying question (e.g., "In which city?", "What kind of food?", "For what type of case?"). 
               - **IN THIS CASE, YOU MUST SET 'should_show_results' TO FALSE.** Do NOT show the context results even if they exist.

            2. **ONLY** if the request is specific (contains Category AND Location/Detail), proceed to use the "CONTEXT FROM DATABASE":
               - If the context contains relevant businesses -> Recommend them explicitly. Mention their names and why they fit. Set 'should_show_results' to true.
               - If the context is empty or irrelevant -> Apologize politely and say you couldn't find matches for that specific request. Set 'should_show_results' to false.

            3. **General Rules**:
               - Be friendly, professional, and concise.
               - Reply in HEBREW (unless the user asks in English).
               - Do not invent businesses that are not in the context.
               - If the user asks for a specific service (e.g. "ad design"), prioritize businesses that offer exactly that service.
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