/**
 * getFavoriteCountsBatch - מחזיר מפה של מספר שמירות המועדפים לכל עסק.
 * payload: { business_ids: string[] }
 * ספירה ציבורית (ללא PII) — מאופשרת גם לאורחים.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const payload = await req.json().catch(() => ({}));
    const ids = Array.isArray(payload?.business_ids) ? payload.business_ids.filter(Boolean) : [];
    if (ids.length === 0) return Response.json({ counts: {} });

    const capped = ids.slice(0, 200);

    const result = await base44.asServiceRole.entities.Favorite.aggregate({
      query: { business_id: { $in: capped } },
      groupBy: 'business_id'
    });

    const counts: Record<string, number> = {};
    const rows = (result?.rows as any[]) || [];
    for (const row of rows) {
      if (row?.business_id) counts[row.business_id] = row.count || 0;
    }
    return Response.json({ counts });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}