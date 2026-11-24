import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';
import { secrets } from 'base44:runtime';
import { PILOT_LISTS, TEST_PHONES, normalizePhoneIL } from '../../shared/tzintuk.ts';
import { disablePendingYemotTasks } from '../../shared/tzintukTasks.ts';

// שינוי טלפון או רשימה מבטל את האימות ומשבית את השירות עד לאימות מחדש על ידי מנהל
async function resetVerification(service, userId) {
  const stRes = await service.entities.TzintukSettings.filter({ user_id: userId }, { limit: 1 });
  const s = (stRes.items || [])[0];
  if (s) {
    await service.entities.TzintukSettings.update(s.id, {
      service_enabled: false, list_membership_verified: false, verified_at: null,
    });
  }
  return !!s;
}

// קריאה-בלבד מול ימות המשיח: תוכן רשימת צינתוקים. אסור לשנות מנויים או רשימות בקו.
async function readYemotListNumbers(listNum) {
  const apiKey = secrets.get('YEMOT_API_KEY');
  if (!apiKey) return { ok: false, detail: 'YEMOT_API_KEY חסר', numbers: null };
  try {
    const res = await fetch('https://www.call2all.co.il/ym/api/TzintukimListManagement', {
      method: 'POST',
      headers: { Authorization: apiKey, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ action: 'getlistEnteres', TzintukimList: String(listNum) }).toString(),
      signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    const redacted = text.split(apiKey).join('[redacted]');
    if (!res.ok) return { ok: false, detail: `HTTP ${res.status}: ${redacted.slice(0, 200)}`, numbers: null };
    let data = {};
    try { data = JSON.parse(text); } catch { /* תשובה לא מוכרת */ }
    if (String(data.responseStatus) !== 'OK') {
      return { ok: false, detail: `תשובת ספק: ${String(data.message || data.responseStatus || 'unknown').slice(0, 200)}`, numbers: null };
    }
    // התשובה כוללת enteres כמערך אובייקטים { phone, name, active } — השדות נקראים במפורש
    const rawList = Array.isArray(data.enteres) ? data.enteres : [];
    const members = rawList.map((m) => ({
      phone: String((m && m.phone) || '').trim(),
      name: String((m && m.name) || '').trim(),
      active: !!(m && (m.active === true || m.active === 'true' || m.active === 1 || m.active === '1')),
    }));
    const activeMembers = members.filter((m) => m.active);
    return {
      ok: true,
      detail: `נמצאו ${members.length} מנויים, מתוכם ${activeMembers.length} פעילים`,
      members,
    };
  } catch (e) {
    return { ok: false, detail: `שגיאת רשת: ${e.message}`, numbers: null };
  }
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(err => {
      const status = err.status ?? err.response?.status;
      if (status === 401 || status === 403) return null;
      throw err;
    });
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const service = base44.asServiceRole;

    const body = await req.json().catch(() => ({}));
    const action = body.action || 'list';

    if (action === 'list') {
      const assignments = await service.entities.TzintukListAssignment.list("-created_date", 100);
      // רשימת המשתמשים נשלפת בצד הלקוח בתור מנהל — ישות User אינה זמינה לרשימה מפונקציית שרת
      return Response.json({
        success: true,
        assignments: assignments.items ?? assignments,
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
      const listChanged = !existing || existing.yemot_list !== yemotList;
      const doc = { user_id: targetUserId, user_email: target.email, yemot_list: yemotList, list_label: body.list_label || null };
      let assignment;
      if (existing) {
        assignment = await service.entities.TzintukListAssignment.update(existing.id, doc);
      } else {
        assignment = await service.entities.TzintukListAssignment.create(doc);
      }
      // שינוי רשימה מבטל את האימות ומשבית את השירות עד אימות מחדש
      const verificationReset = listChanged && existing ? await resetVerification(service, targetUserId) : false;
      // השירות הושבת בגלל שינוי רשימה — עוצרים גם את המשימות שכבר נמסרו לימות המשיח
      const disabledTasks = verificationReset ? await disablePendingYemotTasks(service, targetUserId) : [];
      return Response.json({ success: true, assignment, list_changed: listChanged, verification_reset: verificationReset, disabled_tasks: disabledTasks });
    }

    if (action === 'unassign') {
      const targetUserId = body.user_id;
      if (!targetUserId) return Response.json({ error: 'חסר מזהה משתמש' }, { status: 400 });
      const res = await service.entities.TzintukListAssignment.deleteMany({ user_id: targetUserId });
      const verificationReset = await resetVerification(service, targetUserId);
      // הסרת השיוך מבטלת את השירות — עוצרים גם את המשימות שכבר נמסרו לימות המשיח
      const disabledTasks = await disablePendingYemotTasks(service, targetUserId);
      return Response.json({ success: true, deleted: res && res.deleted_count !== undefined ? res.deleted_count : null, verification_reset: verificationReset, disabled_tasks: disabledTasks });
    }

    if (action === 'verify') {
      // אימות מפורש של מנהל: בעלות על הטלפון, ובנפרד בדיקת קריאה מול ימות המשיח
      const targetUserId = body.user_id;
      if (!targetUserId) return Response.json({ error: 'חסר מזהה משתמש' }, { status: 400 });
      const asRes = await service.entities.TzintukListAssignment.filter({ user_id: targetUserId }, { limit: 1 });
      const assignment = (asRes.items || [])[0] || null;
      if (!assignment) return Response.json({ error: 'אין שיוך רשימה למשתמש זה' }, { status: 400 });
      const stRes = await service.entities.TzintukSettings.filter({ user_id: targetUserId }, { limit: 1 });
      const settings = (stRes.items || [])[0] || null;
      if (!settings) return Response.json({ error: 'אין הגדרות שירות למשתמש זה' }, { status: 400 });

      const patch = {};
      const listCheck = { performed: false, ok: null, detail: null, members_count: null, active_count: null, match_found: null };
      const phone = settings.phone || null;

      if (body.verify_phone !== undefined) {
        if (body.verify_phone === true) {
          if (!phone) return Response.json({ error: 'אין טלפון לאימות בעלות' }, { status: 400 });
          if (TEST_PHONES.includes(normalizePhoneIL(phone))) {
            return Response.json({ error: 'טלפון בדיקה (0501234567) אינו ניתן לאימות ואינו מיועד לשליחת אמת' }, { status: 400 });
          }
          patch.phone_verified = true;
        } else {
          patch.phone_verified = false;
          patch.list_membership_verified = false;
          patch.service_enabled = false;
        }
      }

      if (body.verify_list === true) {
        if (!phone) return Response.json({ error: 'אין טלפון להשוואה מול הרשימה' }, { status: 400 });
        const phoneVerifiedNow = patch.phone_verified === true || settings.phone_verified === true;
        if (!phoneVerifiedNow) {
          return Response.json({ error: 'יש לאמת קודם את בעלות על הטלפון' }, { status: 400 });
        }
        const check = await readYemotListNumbers(assignment.yemot_list);
        listCheck.performed = true;
        listCheck.ok = check.ok;
        listCheck.detail = check.detail;
        listCheck.members_count = check.members ? check.members.length : null;
        listCheck.active_count = check.members ? check.members.filter((m) => m.active).length : null;
        const target = normalizePhoneIL(phone);
        listCheck.match_found = !!(check.members && check.members.some((m) => m.active && normalizePhoneIL(m.phone) === target));
        // הרשימה חייבת להכיל בדיוק מנוי פעיל אחד, התואם לטלפון המאומת. חברות ברשימה לבדה אינה הוכחת בעלות.
        if (!check.ok || listCheck.active_count !== 1 || !listCheck.match_found) {
          return Response.json({
            success: false,
            error: `בדיקת הרשימה נכשלה: ${check.ok && check.members ? `הרשימה מכילה ${listCheck.members_count} מנויים (${listCheck.active_count} פעילים) והתאמה לטלפון: ${listCheck.match_found ? 'כן' : 'לא'}` : check.detail}`,
            list_check: listCheck,
          }, { status: 400 });
        }
        patch.list_membership_verified = true;
      }

      if (!Object.keys(patch).length) {
        return Response.json({ error: 'אין פעולת אימות מבוקשת (verify_phone / verify_list)' }, { status: 400 });
      }
      patch.verified_at = new Date().toISOString();
      patch.service_enabled = true;
      const updated = await service.entities.TzintukSettings.update(settings.id, patch);
      return Response.json({ success: true, settings: updated, list_check: listCheck });
    }

    return Response.json({ error: 'פעולה לא מוכרת' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}