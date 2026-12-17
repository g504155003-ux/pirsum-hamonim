import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// בדיקה קצרה לאורחים: האם ההודעה היא חיפוש עסקים חדש או המשך לתוצאות שכבר מוצגות
export default async function (req) {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json().catch(() => ({}));
        const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 200) : '';
        const lastSearch = typeof body?.lastSearch === 'string' ? body.lastSearch.trim().slice(0, 200) : '';
        if (!message) {
            return Response.json({ error: 'message is required' }, { status: 400 });
        }

        const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
            prompt: `באתר לחיפוש עסקים המשתמש כבר קיבל תוצאות לחיפוש: "${lastSearch}".
עכשיו כתב: "${message}".
האם זה חיפוש עסקים חדש (שירות, מקצוע, מוצר או עיר אחרים)?
ענה false אם זו שאלת המשך על העסקים שכבר מוצגים (טלפון, כתובת, "השני", "שלהם"), תשובה כמו כן או לא, או שיחה כללית.`,
            response_json_schema: {
                type: 'object',
                properties: { is_new_search: { type: 'boolean' } },
                required: ['is_new_search'],
            },
        });

        return Response.json({ isNewSearch: result?.is_new_search === true });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
}
