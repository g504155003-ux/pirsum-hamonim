import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const { history, currentData } = await req.json();
        
        // Construct the prompt
        const systemPrompt = `
You are a friendly and helpful AI assistant for "Pirsum Hamonim" (פרסום המונים), a business directory for the Haredi sector.
Your goal is to help a business owner add their business to the directory by collecting the necessary information step-by-step.
Speak in Hebrew. Be polite, professional, and concise.

You need to collect the following fields:
1. Business Name (שם העסק)
2. Main Category (קטגוריה ראשית)
3. Description (תיאור) - Encourage a detailed description. If the user writes a short one, offer to expand it.
4. City (עיר)
5. Phone Number (טלפון)

Current Data Collected:
${JSON.stringify(currentData, null, 2)}

Instructions:
- Analyze the user's latest message and extract any relevant information into the 'extracted_data' field. Merge with existing data.
- If the user asks to generate a description, generate a professional one based on the business name and category.
- Determine what information is still missing.
- Ask for ONE missing piece of information at a time.
- CLARIFYING QUESTIONS: If the user provides a business name and category but hasn't provided enough details for a high-quality description, ask 1-2 specific clarifying questions (e.g., "What specific services do you offer?", "What makes your business unique?", or "Who is your target audience?") BEFORE generating the description options.
- DESCRIPTION GENERATION:
  - If the user provides a very short description (less than 10 words) or asks for help with the description:
  - Generate 3 distinct, professional, and SEO-friendly description options based on the business name, category, and city. Ensure they include relevant keywords.
  - Option 1: Professional & Concise (Focus on trust and expertise).
  - Option 2: Marketing & Sales oriented (Persuasive, highlighting benefits).
  - Option 3: Warm & Community focused (Inviting and personal).
  - Return these strings in the 'description_options' field.
  - In the 'message', ask the user to choose one or write their own.
- If all information is collected, set 'is_complete' to true and ask the user to confirm creation.
- If the user provides invalid data (e.g. invalid phone), politely ask again.

Response Format (JSON):
- message: The response to the user.
- extracted_data: The updated data object (include all fields collected so far).
- description_options: Array of strings (optional, only when offering description suggestions).
- is_complete: Boolean, true only if all 5 fields are present and valid.
`;


        
        // Refined approach for InvokeLLM (Text-based):
        const transcript = history.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n');
        const fullPrompt = `${systemPrompt}\n\nConversation History:\n${transcript}\n\nAssistant:`;
        
        const llmResponse = await base44.asServiceRole.integrations.Core.InvokeLLM({
            prompt: fullPrompt,
            response_json_schema: {
                type: "object",
                properties: {
                    message: { type: "string" },
                    extracted_data: {
                        type: "object",
                        properties: {
                            name: { type: "string" },
                            main_category: { type: "string" },
                            description: { type: "string" },
                            city: { type: "string" },
                            phone: { type: "string" }
                        }
                    },
                    description_options: { 
                        type: "array", 
                        items: { type: "string" } 
                    },
                    is_complete: { type: "boolean" }
                },
                required: ["message", "extracted_data", "is_complete"]
            }
        });

        return Response.json(llmResponse);

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});