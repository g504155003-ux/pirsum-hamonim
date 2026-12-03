import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// ספירת עסקים פעילים — ציבורי וקליל, עם מטמון קצר כדי למנוע ספירה חוזרת בכל טעינת עמוד.
let cachedCount = null;
let cachedAt = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

export default async function (req) {
    try {
        const now = Date.now();
        if (cachedCount !== null && now - cachedAt < CACHE_TTL_MS) {
            return Response.json({ count: cachedCount, cached: true });
        }

        const base44 = createClientFromRequest(req);
        const count = await base44.asServiceRole.entities.Business.count({ is_active: true });

        if (typeof count === 'number') {
            cachedCount = count;
            cachedAt = now;
        }

        return Response.json({ count: typeof count === 'number' ? count : 0 });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
}