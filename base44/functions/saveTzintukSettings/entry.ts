import { phoneCalendarCode } from '../../shared/phoneCalendar.ts';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';
import { REMINDER_MINUTES, normalizePhoneIL } from '../../shared/tzintuk.ts';
import { disablePendingYemotTasks } from '../../shared/tzintukTasks.ts';

function isValidIsraeliPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  return /^0(?:5\d{8}|[23489]\d{7})$/.test(digits);
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const service = base44.asServiceRole;

    const body = await req.json().catch(() => ({}));
    const existingRes = await service.entities.TzintukSettings.filter({ user_id: user.id }, { limit: 1 });
    const existing = (existingRes.items || [])[0] || null;

    if(body.action==='phone_calendar_code') {
      if(!existing?.phone_verified || !existing.list_membership_verified || !existing.service_enabled)
        return Response.json({error:'יש לאמת מספר ראשי ולהפעיל צינתוקים תחילה'},{status:403});
      return Response.json({code:await phoneCalendarCode(user.id,normalizePhoneIL(existing.phone))},{headers:{'Cache-Control':'no-store'}});
    }

    // בלי שדות לשמירה — החזרת המצב הנוכחי (הגדרות + שיוך רשימה לתצוגה בלבד)
    const hasPayload = ['phone', 'default_minutes_before', 'service_enabled', 'quiet_start', 'quiet_end']
      .some((k) => body[k] !== undefined);
    if (!hasPayload) {
      const assignRes = await service.entities.TzintukListAssignment.filter({ user_id: user.id }, { limit: 1 });
      const assignment = (assignRes.items || [])[0] || null;
      return Response.json({
        success: true,
        settings: existing || {
          user_id: user.id, phone: null, phone_verified: false,
          default_minutes_before: 30, service_enabled: true, quiet_start: null, quiet_end: null,
        },
        assignment: assignment ? { yemot_list: assignment.yemot_list, list_label: assignment.list_label || null } : null,
      });
    }

    const patch = {};
    if (body.phone !== undefined) {
      const phone = normalizePhoneIL(body.phone);
      if (phone && !isValidIsraeliPhone(phone)) {
        return Response.json({ error: 'מספר הטלפון אינו תקין (נדרש פורמט ישראלי, למשל 0501234567)' }, { status: 400 });
      }
      const newPhone = phone || null;
      patch.phone = newPhone;
      // פורמט תקין אינו מהווה אימות. שינוי טלפון מבטל את האימותים ומשבית את השירות עד לאימות מחדש על ידי מנהל.
      const changed = !existing || (existing.phone || null) !== newPhone;
      if (changed) {
        patch.phone_verified = false;
        patch.list_membership_verified = false;
        patch.service_enabled = false;
        patch.registration_code_hash = null;
        patch.registration_expires_at = null;
        patch.registration_attempts = 0;
      }
    }
    if (body.default_minutes_before !== undefined) {
      const m = Number(body.default_minutes_before);
      if (!REMINDER_MINUTES.includes(m)) {
        return Response.json({ error: 'זמן ההתראה אינו בין הערכים המותרים' }, { status: 400 });
      }
      patch.default_minutes_before = m;
    }
    if (body.service_enabled !== undefined) patch.service_enabled = !!body.service_enabled && (patch.phone_verified ?? existing?.phone_verified) === true && (patch.list_membership_verified ?? existing?.list_membership_verified) === true;
    if (body.quiet_start !== undefined || body.quiet_end !== undefined) {
      const qs = body.quiet_start !== undefined ? body.quiet_start : (existing ? existing.quiet_start : null);
      const qe = body.quiet_end !== undefined ? body.quiet_end : (existing ? existing.quiet_end : null);
      const hhmm = (v) => v === null || v === '' ? null : String(v);
      if ((qs && !/^([01]\d|2[0-3]):[0-5]\d$/.test(qs)) || (qe && !/^([01]\d|2[0-3]):[0-5]\d$/.test(qe))) {
        return Response.json({ error: 'שעות השקט חייבות להיות בפורמט HH:MM' }, { status: 400 });
      }
      if ((qs && !qe) || (!qs && qe)) {
        return Response.json({ error: 'יש להזין גם תחילה וגם סיום של שעות השקט' }, { status: 400 });
      }
      patch.quiet_start = hhmm(qs);
      patch.quiet_end = hhmm(qe);
    }

    let settings;
    if (existing) {
      settings = await service.entities.TzintukSettings.update(existing.id, patch);
    } else {
      settings = await service.entities.TzintukSettings.create({
        user_id: user.id,
        phone: null, phone_verified: false, default_minutes_before: 30,
        service_enabled: true, quiet_start: null, quiet_end: null,
        ...patch,
      });
    }
    // השירות הושבת (למשל שינוי טלפון) — יש לעצור גם את המשימות שכבר נמסרו לתזמון בימות המשיח
    let disabledTasks = [];
    if (settings && settings.service_enabled === false) {
      disabledTasks = await disablePendingYemotTasks(service, user.id);
    }
    return Response.json({ success: true, settings, disabled_tasks: disabledTasks });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}