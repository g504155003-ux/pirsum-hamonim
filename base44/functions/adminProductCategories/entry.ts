import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// Product categories (תחומים) of the price comparison: list products and move them between categories.
// Admins only. The price database accepts these calls only with PRICE_ADMIN_SECRET, which stays on the server.
const API = 'https://cjwaywprzeirpiwdocaj.supabase.co/rest/v1/rpc/';
const PUBLIC_KEY = 'sb_publishable_ZmWO1jxpFJy60R9OzxA9Kg_RG7h2cHO';

async function rpc(name: string, body: Record<string, unknown>) {
    const response = await fetch(API + name, {
        method: 'POST',
        headers: { apikey: PUBLIC_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error('price database refused (' + response.status + ')');
    return data;
}

const isItems = (items: unknown) => Array.isArray(items) && items.length > 0 && items.length <= 500 &&
    items.every((x: any) => x && typeof x.code === 'string' && typeof (x.scope ?? '') === 'string');

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();
        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Forbidden — admin only' }, { status: 403 });
        }
        const secret = Deno.env.get('PRICE_ADMIN_SECRET');
        if (!secret) return Response.json({ error: 'Server not configured' }, { status: 503 });

        const body = await req.json().catch(() => ({}));
        const { action } = body;

        if (action === 'list') {
            const data = await rpc('price_v2_admin_products', {
                p_secret: secret,
                p_query: String(body.query ?? '').slice(0, 100),
                p_category: String(body.category ?? '').slice(0, 30),
                p_manual: body.manual === 'manual' || body.manual === 'auto' ? body.manual : '',
                p_offset: Math.max(0, Number(body.offset) || 0),
                p_limit: 50,
                p_subcategory: String(body.subcategory ?? '').slice(0, 30),
            });
            return Response.json(data);
        }
        if (action === 'set') {
            if (!isItems(body.items) || typeof body.category !== 'string') {
                return Response.json({ error: 'Bad request' }, { status: 400 });
            }
            const subcategory = typeof body.subcategory === 'string' ? body.subcategory.slice(0, 30) : '';
            const data = await rpc('price_v2_admin_set_category', {
                p_secret: secret, p_items: body.items, p_category: body.category, p_subcategory: subcategory });
            console.log(`[adminProductCategories] admin=${user.email} set ${body.items.length} -> ${body.category}/${subcategory || 'auto'}`);
            return Response.json(data);
        }
        if (action === 'reset') {
            if (!isItems(body.items)) return Response.json({ error: 'Bad request' }, { status: 400 });
            const data = await rpc('price_v2_admin_reset_category', { p_secret: secret, p_items: body.items });
            console.log(`[adminProductCategories] admin=${user.email} reset ${body.items.length}`);
            return Response.json(data);
        }
        // Site switches: product photos from Open Food Facts and from Rami Levy's image server.
        if (action === 'set_setting') {
            if (!['rami_levy_images', 'off_images'].includes(body.key) || typeof body.on !== 'boolean') {
                return Response.json({ error: 'Bad request' }, { status: 400 });
            }
            const data = await rpc('price_v2_admin_set_setting', { p_secret: secret, p_key: body.key, p_on: body.on });
            console.log(`[adminProductCategories] admin=${user.email} setting ${body.key}=${body.on}`);
            return Response.json(data);
        }
        // Merges (איחוד מוצרים): products each chain sells under its own code, shown as one card.
        if (action === 'merges') {
            const kind = body.kind === 'weight' || body.kind === 'unit' ? body.kind : '';
            const data = await rpc('price_v2_admin_merges', {
                p_secret: secret, p_query: String(body.query ?? '').slice(0, 100), p_kind: kind,
                p_offset: Math.max(0, Number(body.offset) || 0), p_limit: 30 });
            return Response.json(data);
        }
        if (action === 'merge_candidates') {
            const data = await rpc('price_v2_admin_merge_candidates', {
                p_secret: secret, p_query: String(body.query ?? '').slice(0, 100), p_limit: 60 });
            return Response.json(data);
        }
        if (action === 'merge_set') {
            const group = body.group === null ? null : Number(body.group);
            if (!isItems(body.items) || body.items.length > 200 || (group !== null && !(group > 0))) {
                return Response.json({ error: 'Bad request' }, { status: 400 });
            }
            const data = await rpc('price_v2_admin_merge_set', { p_secret: secret, p_items: body.items, p_group: group });
            console.log(`[adminProductCategories] admin=${user.email} merge_set ${body.items.length} -> ${group ?? 'none'}`);
            return Response.json(data);
        }
        if (action === 'merge_reset') {
            if (!isItems(body.items) || body.items.length > 200) return Response.json({ error: 'Bad request' }, { status: 400 });
            const data = await rpc('price_v2_admin_merge_reset', { p_secret: secret, p_items: body.items });
            return Response.json(data);
        }
        if (action === 'merge_create') {
            const title = String(body.title ?? '').trim().slice(0, 120);
            if (title.length < 2 || (body.kind !== 'weight' && body.kind !== 'unit')) {
                return Response.json({ error: 'Bad request' }, { status: 400 });
            }
            const data = await rpc('price_v2_admin_merge_create', { p_secret: secret, p_title: title, p_kind: body.kind });
            console.log(`[adminProductCategories] admin=${user.email} merge_create ${title}/${body.kind}`);
            return Response.json(data);
        }
        if (action === 'merge_rename') {
            const group = Number(body.group);
            if (!(group > 0)) return Response.json({ error: 'Bad request' }, { status: 400 });
            const data = await rpc('price_v2_admin_merge_rename', {
                p_secret: secret, p_group: group, p_title: String(body.title ?? '').trim().slice(0, 120) });
            return Response.json(data);
        }
        return Response.json({ error: 'Unknown action' }, { status: 400 });
    } catch (error) {
        console.error('[adminProductCategories] error:', (error as Error).message);
        return Response.json({ error: 'Failed' }, { status: 500 });
    }
});
