import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const { messages } = await req.json();

        if (!messages || !Array.isArray(messages) || messages.length === 0) {
            return Response.json({ error: "Messages array is required" }, { status: 400 });
        }

        const lastUserMessage = messages[messages.length - 1].content;

        // 1. Search for relevant businesses using smartSearch
        // We invoke the existing function internally
        const searchResponse = await base44.functions.invoke('smartSearch', { query: lastUserMessage });
        const searchResults = searchResponse.data?.results || [];

        // 2. Format context from search results
        let businessesContext = "";
        if (searchResults.length > 0) {
            businessesContext = "Found the following relevant businesses:\n\n";
            searchResults.slice(0, 5).forEach((b, i) => { // Top 5 results for context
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
            
            INSTRUCTIONS:
            1. Answer the user's question based PRIMARILY on the "CONTEXT FROM DATABASE".
            2. If relevant businesses are listed, recommend them explicitly. Mention their names and why they fit.
            3. If no businesses are found, apologize politely and suggest broader search terms or categories.
            4. Be friendly, professional, and concise.
            5. Reply in HEBREW (unless the user asks in English).
            6. Do not invent businesses that are not in the context.
            7. If the user asks for a specific service (e.g. "ad design"), prioritize businesses that offer exactly that service, even if others are related.
            8. IMPORTANT: If the user's request is vague, broad, or lacks location (e.g. "I need a plumber", "food", "lawyer"), DO NOT provide recommendations yet. Instead, ASK A CLARIFYING QUESTION (e.g. "In which city?", "What specific service?"). In this case, set 'should_show_results' to false.
            9. Only when you have enough information to give good recommendations, set 'should_show_results' to true.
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
            related_businesses: llmRes.should_show_results ? searchResults.slice(0, 5) : []
        });

    } catch (error) {
        console.error('Agent search error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});