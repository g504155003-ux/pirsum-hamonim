import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// חיפוש עסקים עבור הסוכן: עוטף את מנוע החיפוש של האתר ומחזיר רק עסקים שאומתו כרלוונטיים,
// מדורגים לפי התאמה, ללא השלמה למספר קבוע של תוצאות.
export default async function (req) {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json().catch(() => ({}));
        const query = typeof body?.query === 'string' ? body.query.trim().slice(0, 200) : '';
        if (!query) {
            return Response.json({ error: 'query is required' }, { status: 400 });
        }

        // מנוע החיפוש מחזיר מידע ציבורי בלבד; קריאה בשירות מבטיחה חיפוש גם לאורחים לא מחוברים.
        const searchResponse = await base44.asServiceRole.functions.invoke('smartSearchV5', { query });
        const results = Array.isArray(searchResponse?.data?.results) ? searchResponse.data.results : [];

        const businesses = results.slice(0, 20).map((business) => ({
            id: business.id,
            name: business.name,
            description: business.description || '',
            categories: business.categories || [],
            locations: business.locations || [],
            phone_numbers: business.phone_numbers || [],
            relevance: typeof business.relevance === 'number' ? business.relevance : null,
        }));

        return Response.json({ count: businesses.length, results: businesses });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
}