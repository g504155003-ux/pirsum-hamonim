import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// לייק / ביטול לייק למבצע (כרטיסי "מבצעים חדשים" בדף הבית).
// כל משתמש מחובר יכול לסמן לייק פעם אחת לכל מבצע. המונה (Deal.likes_count) מתעדכן כאן
// דרך service role, כי לגולשים אין הרשאת עדכון למבצעים של אחרים.
Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { dealId } = (await req.json().catch(() => ({}))) || {};
        if (!dealId) {
            return Response.json({ error: 'Missing dealId' }, { status: 400 });
        }

        const db = base44.asServiceRole.entities;
        const deal = await db.Deal.get(dealId);
        if (!deal) {
            return Response.json({ error: 'Deal not found' }, { status: 404 });
        }

        const mine = await db.DealLike.filter({ deal_id: dealId, user_email: user.email });
        let liked;
        if (mine.length) {
            await Promise.all(mine.map((l) => db.DealLike.delete(l.id)));
            liked = false;
        } else {
            await db.DealLike.create({ deal_id: dealId, user_email: user.email });
            liked = true;
        }

        // recount instead of +1/-1 so the number can never drift
        const all = await db.DealLike.filter({ deal_id: dealId }, '-created_date', 10000);
        const likes = all.length;
        await db.Deal.update(dealId, { likes_count: likes });

        return Response.json({ liked, likes });
    } catch (error) {
        console.error('toggleDealLike error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});
