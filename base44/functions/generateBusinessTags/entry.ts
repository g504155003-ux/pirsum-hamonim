import { createClientFromRequest } from 'npm:@base44/sdk@0.8.3';

export default Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
        }

        const { name, description, detailed_description } = await req.json();

        if (!name || !description || !detailed_description) {
            return new Response(JSON.stringify({ error: "Missing required fields" }), { status: 400, headers: { "Content-Type": "application/json" } });
        }

        // Strip HTML from detailed_description for cleaner AI input
        const plainDetailed = (detailed_description || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

        // Always fetch fresh categories from the database
        const allCats = await base44.entities.Category.list().catch(() => []);
        const existing_categories = (allCats || []).map(c => c.name).filter(Boolean).sort();

        const existingList = existing_categories.join(', ');

        const prompt = `
            אתה מומחה לתיוג עסקים בפלטפורמת "פרסום המונים" לקהילה החרדית.

            פרטי העסק:
            שם העסק: ${name}
            תיאור קצר: ${description}
            תיאור מפורט: ${plainDetailed}

            מאגר התגיות הקיים במערכת:
            ${existingList}

            משימה: בחר עד 20 תגיות רלוונטיות לעסק זה.

            כללים:
            1. קודם כל, נסה למצוא תגיות מתאימות מהמאגר הקיים למעלה.
            2. אם אין מספיק תגיות מתאימות במאגר, צור תגיות חדשות רלוונטיות כדי להשלים.
            3. אם לעסק יש אופי עשיר ומגוון (תיאורים מפורטים, שירותים מרובים, תחומים רחבים) — שאף להגיע ל-20 תגיות.
            4. אם לעסק אין מספיק אופי (תיאורים קצרים או כלליים מאוד) — הסתפק בכמה שיותר קרוב ל-10 תגיות, ואל תיצור תגיות פחות רלוונטיות רק כדי למלא מקום.
            5. כל תגית צריכה להיות מילה או ביטוי קצר (1-3 מילים) בעברית.
            6. התגיות צריכות להיות מונחים שלקוחות פוטנציאליים יחפשו כשמחפשים עסק כזה.
            7. אל תכפיל תגיות. החזר רק תגיות רלוונטיות באמת.

            החזר את התגיות כמערך של מחרוזות בעברית.
        `;

        const response = await base44.asServiceRole.integrations.Core.InvokeLLM({
            prompt: prompt,
            response_json_schema: {
                type: "object",
                properties: {
                    tags: {
                        type: "array",
                        items: { type: "string" }
                    }
                },
                required: ["tags"]
            }
        });

        let tags = (response && response.tags) || [];

        // Clean up tags: trim, remove empties, dedupe, cap at 20
        const seen = new Set();
        tags = tags
            .map(t => (t || '').trim())
            .filter(t => t.length > 0)
            .filter(t => {
                if (seen.has(t)) return false;
                seen.add(t);
                return true;
            })
            .slice(0, 20);

        // Create new categories that don't exist in the database
        const existingSet = new Set((existing_categories || []).map(c => c.trim()));
        const newTags = tags.filter(t => !existingSet.has(t));

        for (const tag of newTags) {
            try {
                await base44.entities.Category.create({ name: tag });
            } catch (e) {
                // might already exist (race condition) — ignore
            }
        }

        return new Response(JSON.stringify({ tags }), { headers: { "Content-Type": "application/json" } });

    } catch (error) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { "Content-Type": "application/json" } });
    }
});