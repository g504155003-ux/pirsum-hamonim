import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

// פונקציה מאובטחת לניהול משתמשים — רק Admin מורשה.
// פעולות: disable (חסימה), enable (שחרור), setRole (שינוי תפקיד — רק admin יכול לשנות role).
// IMPORTANT: זו הדרך היחידה המאושרת לשנות role של משתמש במערכת.

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Forbidden — admin only' }, { status: 403 });
        }

        const body = await req.json().catch(() => ({}));
        const { action, targetUserId, role, disabled, disabled_reason } = body;

        if (!action || !targetUserId) {
            return Response.json({ error: 'Missing action or targetUserId' }, { status: 400 });
        }

        // מניעת self-demotion מקרית
        if (targetUserId === user.id && action === 'setRole' && role !== 'admin') {
            return Response.json({ error: 'Cannot change your own role to non-admin' }, { status: 400 });
        }

        let updateData = {};

        if (action === 'disable') {
            updateData = { disabled: true, disabled_reason: disabled_reason || 'חסום על ידי מנהל' };
        } else if (action === 'enable') {
            updateData = { disabled: false, disabled_reason: null };
        } else if (action === 'setRole') {
            const allowedRoles = ['user', 'admin'];
            if (!allowedRoles.includes(role)) {
                return Response.json({ error: 'Invalid role. Allowed: user, admin' }, { status: 400 });
            }
            updateData = { role };
        } else {
            return Response.json({ error: 'Unknown action' }, { status: 400 });
        }

        const updated = await base44.asServiceRole.entities.User.update(targetUserId, updateData);

        console.log(`[adminManageUser] admin=${user.email} action=${action} target=${targetUserId} data=${JSON.stringify(updateData)}`);

        return Response.json({ success: true, updated });

    } catch (error) {
        console.error('[adminManageUser] error:', error.message);
        return Response.json({ error: error.message }, { status: 500 });
    }
});