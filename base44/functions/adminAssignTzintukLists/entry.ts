import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { PILOT_LISTS } from '../../shared/tzintuk.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const service = base44.asServiceRole;

    const body = await req.json().catch(() => ({}));
    const action = body.action || 'list';

    if (action === 'list') {
      const assignments = await service.entities.TzintukListAssignment.list({ limit: 100 });
      // רשימת המשתמשים נשלפת בצד הלקוח בתור מנהל — ישות User אינה זמינה לרשימה מפונקציית שרת
      return Response.json({
        success: true,
        assignments: assignments.items || [],
        pilot_lists: PILOT_LISTS,
      });
    }

    if (action === 'assign') {
      const targetUserId = body.user_id;
      const yemotList = String(body.yemot_list || '').trim();
      if (!targetUserId) return Response.json({ error: 'חסר מזהה משתמש' }, { status: 400 });
      if (!PILOT_LISTS.includes(yemotList)) {
        return Response.json({ error: `בפיילוט מותרות רק הרשימות: ${PILOT_LISTS.join(', ')}` }, { status: 400 });
      }
      let target;
      try { target = await base44.entities.User.get(targetUserId); } catch { target = null; }
      if (!target) return Response.json({ error: 'המשתמש לא נמצא' }, { status: 404 });

      // מניעת כפילות: רשימה אחת לכל משתמש בפיילוט
      const existingRes = await service.entities.TzintukListAssignment.filter({ user_id: targetUserId }, { limit: 1 });
      const existing = (existingRes.items || [])[0] || null;
      const doc = { user_id: targetUserId, user_email: target.email, yemot_list: yemotList, list_label: body.list_label || null };
      let assignment;
      if (existing) {
        assignment = await service.entities.TzintukListAssignment.update(existing.id, doc);
      } else {
        assignment = await service.entities.TzintukListAssignment.create(doc);
      }
      return Response.json({ success: true, assignment });
    }

    if (action === 'unassign') {
      const targetUserId = body.user_id;
      if (!targetUserId) return Response.json({ error: 'חסר מזהה משתמש' }, { status: 400 });
      const res = await service.entities.TzintukListAssignment.deleteMany({ user_id: targetUserId });
      return Response.json({ success: true, deleted: res && res.deleted_count !== undefined ? res.deleted_count : null });
    }

    return Response.json({ error: 'פעולה לא מוכרת' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}