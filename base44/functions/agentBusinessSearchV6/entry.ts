import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// חיפוש עסקים לבאנר "לא יודעים מה לחפש" בעמוד הבית: עוטף את smartSearchV6 ומחזיר רק מידע ציבורי.
// העוזר החכם והחיפוש הראשי ממשיכים להשתמש ב-agentBusinessSearch (גרסה 5).
export default async function (req) {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json().catch(() => ({}));
        const query = typeof body?.query === 'string' ? body.query.trim().slice(0, 200) : '';
        if (!query) {
            return Response.json({ error: 'query is required' }, { status: 400 });
        }

        const searchResponse = await base44.asServiceRole.functions.invoke('smartSearchV6', { query });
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
