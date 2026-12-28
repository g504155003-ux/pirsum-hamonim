/**
 * generateBusinessSeoPages
 * מסנכרן רשומות BusinessSeoPage לכל שילוב אפשרי של עסק × קטגוריה × עיר.
 * מופעל מהאוטומציה "יצירת דפי SEO לעסק" (עם event.entity_id) או ידנית עם business_id.
 * כל הפעולות מתבצעות ב-service role — כתיבה ל-BusinessSeoPage מוגבלת למנהל ב-RLS.
 * דפים קיימים אינם נמחקים מראש: נוצרים רק חסרים, מתעדכנים רק שינויים, ורק בסוף מוסרים דפים שאינם רלוונטיים.
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { syncBusinessSeoPages } from '../../shared/businessSeoPages.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const db = base44.asServiceRole.entities;

    const body = await req.json().catch(() => ({}));
    const targetId = body?.business_id || body?.event?.entity_id || body?.entity_id || body?.trigger?.entity_id;
    if (!targetId) {
      return Response.json({ error: 'חסר business_id' }, { status: 400 });
    }

    const biz = await db.Business.get(targetId).catch((e) => (e?.status === 404 ? null : Promise.reject(e)));
    if (!biz) {
      return Response.json({ error: 'עסק לא נמצא' }, { status: 404 });
    }

    const result = await syncBusinessSeoPages(db, biz);
    return Response.json({ success: true, business: biz.name, ...result });
  } catch (error) {
    console.error('generateBusinessSeoPages error:', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
