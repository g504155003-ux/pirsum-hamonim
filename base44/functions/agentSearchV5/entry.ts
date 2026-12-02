import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const { messages, mode } = await req.json();

        if (!messages || !Array.isArray(messages) || messages.length === 0) {
            return Response.json({ error: "Messages array is required" }, { status: 400 });
        }

        const lastUserMessage = messages[messages.length - 1].content;

        // ─── אם המצב הוא 'publish' — ענה ישר על הרשמה ואל תחפש עסקים ─────────
        if (mode === 'publish') {
            const llmRes = await base44.asServiceRole.integrations.Core.InvokeLLM({
                prompt: `
                    אתה עוזר ידידותי של אתר "פרסום המונים" — פלטפורמה לפרסום עסקים בקהילה החרדית.
                    המשתמש רוצה לפרסם/לרשום את העסק שלו באתר שלנו.
                    
                    שיחה עד כה:
                    ${messages.map(m => `${m.role === 'user' ? 'משתמש' : 'עוזר'}: ${m.content}`).join('\n')}
                    
                    הודעת המשתמש: "${lastUserMessage}"
                    
                    הנחיות:
                    - ענה בעברית בלבד.
                    - אסור לחפש או להציג עסקים אחרים.
                    - הסבר את תהליך הרישום באתר שלנו:
                     1. לחץ על [פרסם עסק בחינם!](https://pirsum-hamonim.com/Dashboard) בתפריט העליון כדי להיכנס ללוח הבקרה
                     2. מלא את הטופס: שם העסק, תיאור, קטגוריות, מיקום, טלפון ותמונות
                     3. לאחר השליחה, העסק עובר לאישור מנהל ויופיע לאחר האישור
                    - אם יש שאלות ספציפיות על התהליך, ענה עליהן בנפרד.
                    - תהיה חם ומעודד.
                `,
                response_json_schema: {
                    type: "object",
                    properties: {
                        content: { type: "string" },
                        follow_up_suggestions: { type: "array", items: { type: "string" } }
                    },
                    required: ["content"]
                }
            });

            return Response.json({
                role: "assistant",
                content: llmRes.content,
                related_businesses: [],
                follow_up_suggestions: llmRes.follow_up_suggestions || ['מה עלות הפרסום?', 'כמה זמן לוקח האישור?', 'איך מגיעים ללוח הבקרה?']
            });
        }

        // ─── זיהוי סמנטי: האם המשתמש רוצה לפרסם עסק? ────────────────────────
        // אם mode === 'search' נדלג על הזיהוי. אחרת נבדוק.
        if (mode !== 'search') {
            const intentCheckRes = await base44.asServiceRole.integrations.Core.InvokeLLM({
                prompt: `
                    קרא את ההודעה הבאה מהמשתמש וקבע את כוונתו:
                    
                    הודעה: "${lastUserMessage}"
                    
                    האם המשתמש רוצה:
                    A) לפרסם / לרשום / להוסיף / להעלות את העסק שלו לאתר "פרסום המונים"
                    B) לחפש / למצוא עסק קיים באתר
                    C) שאלה כללית או לא ברור
                    
                    דוגמאות לסוג A: "אני רוצה לפרסם עסק", "איך מוסיפים עסק", "איפה נרשמים", "איך עולים לאתר", "אני רוצה שהעסק שלי יופיע"
                    דוגמאות לסוג B: "אני מחפש רואה חשבון", "יש כאן קייטרינג", "המלץ לי על עסק"
                    
                    ענה רק: A, B, או C
                `,
            });

            const intent = (typeof intentCheckRes === 'string' ? intentCheckRes : '').trim().toUpperCase();

            if (intent === 'A') {
                const publishRes = await base44.asServiceRole.integrations.Core.InvokeLLM({
                    prompt: `
                        אתה עוזר ידידותי של אתר "פרסום המונים".
                        המשתמש רוצה לפרסם את העסק שלו.
                        אסור לחפש או להציג עסקים אחרים.
                        
                        הסבר בקצרה את תהליך הרישום:
                        1. לחץ על [פרסם עסק בחינם!](https://pirsum-hamonim.com/Dashboard) בתפריט העליון כדי להיכנס ללוח הבקרה
                        2. מלא את הטופס: שם העסק, תיאור, קטגוריה, מיקום, טלפון ותמונות
                        3. המתנה לאישור מנהל — לאחר האישור העסק מופיע באתר
                        
                        ענה בעברית, חם ומזמין.
                    `,
                    response_json_schema: {
                        type: "object",
                        properties: {
                            content: { type: "string" },
                            follow_up_suggestions: { type: "array", items: { type: "string" } }
                        },
                        required: ["content"]
                    }
                });

                return Response.json({
                    role: "assistant",
                    content: publishRes.content,
                    related_businesses: [],
                    follow_up_suggestions: publishRes.follow_up_suggestions || ['מה עלות הפרסום?', 'כמה זמן לוקח האישור?', 'מה כולל הפרסום?']
                });
            }
        }

        // ─── מצב חיפוש עסקים (search) ────────────────────────────────────────
        const recentMessages = messages.slice(-6);
        const userMessages = recentMessages.filter(m => m.role === 'user').map(m => m.content);
        // Resolve follow-up questions, replacements, exclusions and location constraints to ONE current intent.
        // Never feed concatenated contradictory instructions into the search engine.
        const normalizedMessages = userMessages.filter(x => typeof x === 'string' &&
            x.trim() && !/^(אני רוצה לחפש עסק|שלום|היי)$/.test(x.trim()));
        // A single clear request needs no separate LLM call to reconstruct the conversation.
        const resolvedIntent = normalizedMessages.length <= 1
            ? {search_query: normalizedMessages[0] || lastUserMessage,
               clarification_needed: false, clarification_question: ''}
            : await base44.asServiceRole.integrations.Core.InvokeLLM({
            prompt: `You normalize a Hebrew business-directory search conversation into CURRENT instructions.
            User messages in chronological order (last one takes precedence):
            ${JSON.stringify(normalizedMessages.slice(-8))}
            Rules:
            - Replace any earlier city/service/budget that the user explicitly changed.
            - Preserve other constraints from earlier messages, especially hard exclusions (לא, בלי, רק).
            - Do not invent a profession, location, budget or desired service.
            - Ignore mere greetings or a first-step "אני רוצה לחפש עסק".
            - Return one stand-alone search_query in Hebrew, phrased as a user's request.
            - Preserve the essential original desired service, mandatory exclusions and location.
            - Set clarification_needed true only if the profession/service cannot be determined.
            Return JSON {search_query:string, clarification_needed:boolean, clarification_question:string}.`,
            response_json_schema: {
                type: 'object',
                properties: {
                    search_query: {type:'string'},
                    clarification_needed: {type:'boolean'},
                    clarification_question: {type:'string'}
                },
                required:['search_query','clarification_needed','clarification_question']
            }
        }).catch(() => ({
            search_query: normalizedMessages.slice(-3).join(' '),
            clarification_needed: false,
            clarification_question: ''
        }));
        const rawQuery = String(resolvedIntent?.search_query || lastUserMessage).trim().slice(0, 350);
        if (resolvedIntent?.clarification_needed || !rawQuery) {
            return Response.json({
                role: 'assistant',
                content: resolvedIntent?.clarification_question || 'איזה סוג שירות או בעל מקצוע אתה מחפש?',
                related_businesses: [],
                follow_up_suggestions: []
            });
        }

        const searchResponse = await base44.functions.invoke('smartSearchV5', { query: rawQuery });
        const searchResults = searchResponse.data?.results || [];
        const searchFailed = searchResponse.status >= 400 || !!searchResponse.data?.error || searchResponse.data?.search_version !== 2;
        if (searchFailed) {
            return Response.json({
                role: 'assistant', content: 'החיפוש לא זמין כרגע. אנא נסה שוב.',
                related_businesses: [], follow_up_suggestions: []
            });
        }

        let businessesContext = "";
        if (searchResults.length > 0) {
            businessesContext = "Found the following relevant businesses (showing top 30 out of " + searchResults.length + "):\n\n";
            searchResults.slice(0, 30).forEach((b, i) => {
                businessesContext += `${i + 1}. **${b.name}**\n`;
                businessesContext += `   Description: ${b.description || 'N/A'}\n`;
                businessesContext += `   Categories: ${b.categories?.join(', ') || 'N/A'}\n`;
                if (b.site_summary) businessesContext += `   Business website summary (auto-generated from the business's own site; use only as supporting evidence): ${b.site_summary}\n`;
                businessesContext += `   Location: ${b.locations?.join(', ') || 'N/A'}\n`;
                businessesContext += `   Phone: ${b.phone_numbers?.map(p => p.number).join(', ') || 'N/A'}\n`;
                businessesContext += `   Active offer/announcement: ${b.active_promotion ? 'YES (details only in attachment)' : 'NO'}\n`;
                businessesContext += `   ID: ${b.id}\n\n`;
            });
        } else {
            businessesContext = "No specific businesses found matching the query directly in the index.\n";
        }

        const historyText = messages.slice(-8, -1).map(m => `${m.role === 'user' ? 'משתמש' : 'עוזר'}: ${m.content}`).join('\n');

        const prompt = `
            You are a helpful AI assistant for "Pirsum Hamonim" - a business directory in the Orthodox Jewish community in Israel.
            
            PREVIOUS CONVERSATION HISTORY:
            ${historyText}
            
            Current User Message: "${lastUserMessage}"
            
            CURRENT RESOLVED USER REQUEST: ${rawQuery}
            CONTEXT FROM DATABASE (Search Results based on current request):
            ${businessesContext}
            
            INSTRUCTIONS:
            
            1. READ THE FULL CONVERSATION HISTORY - Always consider what was said in previous messages.
               - If the user previously mentioned a service/category and now gives a location, combine them.
               - NEVER forget previous context from the conversation.
            
            2. AMBIGUITY CHECK: 
               - A location is OPTIONAL. If service is understood and suitable businesses exist, SHOW results immediately.
               - Ask a clarification only if the actual service is ambiguous enough to prevent matching.
               - Set 'should_show_results' TO FALSE only if still missing essential info.

            3. Show Results:
               - Use the "CONTEXT FROM DATABASE" to recommend specific businesses. Do not imply that a business provides a service unless its stated description, categories or website summary support the claim.
               - Explain the strongest choices first, but show ALL businesses independently verified by
                 smartSearchV5 for the requested service; do not arbitrarily omit additional valid vendors.
               - Only recommend businesses whose SPECIFIC stated service solves the request.
               - Exclude businesses that conflict with negation, location or mandatory constraints.
               - Mention ONLY selected business names and their evidence-backed service.
               - If context is empty or irrelevant, explain that there is no confirmed match; set 'should_show_results' to false.
               - Never claim to have recommended businesses without supplying their IDs.
               - Do not invent any discount or offer details. Active promotion notices are added
                 from verified backend data after your reply, not from your speculation.

            4. Rules:
              - Be friendly, professional, and concise.
              - Reply in HEBREW (unless user asks in English).
              - Do not invent businesses not in the context.
              - NEVER include business IDs in your response text.
        `;

        const llmRes = await base44.asServiceRole.integrations.Core.InvokeLLM({
            prompt: prompt,
            response_json_schema: {
                type: "object",
                properties: {
                    content: { type: "string", description: "The response message to the user" },
                    should_show_results: { type: "boolean" },
                    recommended_business_ids: { type: "array", items: { type: "string" } },
                    follow_up_suggestions: { type: "array", items: { type: "string" } }
                },
                required: ["content", "should_show_results"]
            }
        });

        let relatedBusinesses = [];
        if (llmRes.should_show_results || searchResults.length > 0) {
            if (llmRes.recommended_business_ids && llmRes.recommended_business_ids.length > 0) {
                const businessMap = new Map(searchResults.map(b => [b.id, b]));
                const selected = new Set();
                relatedBusinesses = llmRes.recommended_business_ids
                    .filter(id => businessMap.has(id) && !selected.has(id) && selected.add(id))
                    .slice(0, 12).map(id => businessMap.get(id));
                // The engine has already verified relevance; do not hide valid additional providers
                // merely because the language model highlighted only three in its explanation.
                relatedBusinesses.push(...searchResults.filter(b => !selected.has(b.id))
                    .slice(0, Math.max(0, 12 - relatedBusinesses.length)));

            } else {
                // SmartSearchV2 already checked the relevance of each returned business.
                relatedBusinesses = searchResults.slice(0, 12);
            }
        }

        // Deterministic notice: every promoted business is a VERIFIED search result
        // with an unexpired, visible promotion attachment. This is not AI inference.
        const promoted = relatedBusinesses.filter(b => b.active_promotion);
        const promotionNotes = promoted.map(b =>
            `🎁 ל\u200e${b.name} יש כעת מבצע או הודעה מיוחדת בתוקף. אפשר לצפות בפרטים בכרטיס העסק.`);
        const answer = [
            String(llmRes.content || ''),
            ...(promotionNotes.length ? ['**מבצעים ועדכונים של העסקים שהומלצו:**',
                ...promotionNotes] : [])
        ].filter(Boolean).join('\n\n');

        return Response.json({
            role: "assistant",
            content: answer,
            related_businesses: relatedBusinesses,
            resolved_query: rawQuery,
            follow_up_suggestions: llmRes.follow_up_suggestions || []
        });

    } catch (error) {
        console.error('Agent search error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});