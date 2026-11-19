import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// לייקים למבצעים (כרטיסי "מבצעים חדשים" בדף הבית).
// מפתח המבצע (deal_id ב-DealLike) הוא מזהה רשומת Deal, או "promo:<businessId>" למבצע-תמונה זמנית של עסק,
// או "biz:<businessId>" ללייק לעסק עצמו (נפרד ממועדפים).
//
// { counts: [key, ...] }  → { counts: { key: n } }  (פתוח גם לגולשים לא מחוברים)
// { dealId: key }         → לייק / ביטול לייק של המשתמש המחובר → { liked, likes }
Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const db = base44.asServiceRole.entities;
        const body = (await req.json().catch(() => ({}))) || {};

        if (Array.isArray(body.counts)) {
            const keys = body.counts.filter((k) => typeof k === 'string').slice(0, 100);
            const counts = {};
            await Promise.all(keys.map(async (k) => {
                counts[k] = (await db.DealLike.filter({ deal_id: k }, '-created_date', 10000)).length;
            }));
            return Response.json({ counts });
        }

        const user = await base44.auth.me().catch(() => null);
        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const key = body.dealId;
        if (!key || typeof key !== 'string') {
            return Response.json({ error: 'Missing dealId' }, { status: 400 });
        }

        const bizId = key.startsWith('promo:') ? key.slice(6) : key.startsWith('biz:') ? key.slice(4) : null;
        const deal = bizId ? null : await db.Deal.get(key).catch(() => null);
        if (bizId ? !(await db.Business.get(bizId).catch(() => null)) : !deal) {
            return Response.json({ error: 'Deal not found' }, { status: 404 });
        }

        const mine = await db.DealLike.filter({ deal_id: key, user_email: user.email });
        let liked;
        if (mine.length) {
            await Promise.all(mine.map((l) => db.DealLike.delete(l.id)));
            liked = false;
        } else {
            await db.DealLike.create({ deal_id: key, user_email: user.email });
            liked = true;
        }

        // recount instead of +1/-1 so the number can never drift
        const likes = (await db.DealLike.filter({ deal_id: key }, '-created_date', 10000)).length;
        if (deal) await db.Deal.update(key, { likes_count: likes });

        return Response.json({ liked, likes });
    } catch (error) {
        console.error('toggleDealLike error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});
