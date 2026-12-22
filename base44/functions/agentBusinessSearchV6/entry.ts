import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// חיפוש עסקים לבאנר "לא יודעים מה לחפש" בעמוד הבית.
// קודם smartSearchV72 (מהיר ומדויק); אם החזיר פחות מ-2 תוצאות או נכשל, משלים מ-smartSearchV6 (רחב יותר).
// העוזר החכם והחיפוש הראשי ממשיכים להשתמש ב-agentBusinessSearch (גרסה 5).
const MIN_RESULTS = 2;

async function run(base44, name, query) {
    try {
        const response = await base44.asServiceRole.functions.invoke(name, { query });
        return Array.isArray(response?.data?.results) ? response.data.results : [];
    } catch (_error) {
        return null;
    }
}

export default async function (req) {
    try {
        const base44 = createClientFromRequest(req);
        const body = await req.json().catch(() => ({}));
        const query = typeof body?.query === 'string' ? body.query.trim().slice(0, 200) : '';
        if (!query) {
            return Response.json({ error: 'query is required' }, { status: 400 });
        }

        const primary = await run(base44, 'smartSearchV72', query);
        let results = primary || [];
        let source = 'v72';

        if (primary === null || primary.length < MIN_RESULTS) {
            const fallback = await run(base44, 'smartSearchV6', query);
            if (fallback === null && primary === null) {
                return Response.json({ error: 'search unavailable' }, { status: 503 });
            }
            const seen = new Set(results.map((b) => b.id));
            results = [...results, ...(fallback || []).filter((b) => !seen.has(b.id))];
            source = primary === null ? 'v6' : 'v72+v6';
        }

        const businesses = results.slice(0, 20).map((business) => ({
            id: business.id,
            name: business.name,
            description: business.description || '',
            categories: business.categories || [],
            locations: business.locations || [],
            phone_numbers: business.phone_numbers || [],
            relevance: typeof business.relevance === 'number' ? business.relevance : null,
        }));

        return Response.json({ count: businesses.length, results: businesses, source });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
}
