import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';
import { SETTING_KEYS } from '../../shared/tzintuk.ts';
import { disablePendingYemotTasks } from '../../shared/tzintukTasks.ts';

// מתג עצירה גלובלי — הפעלתו משביתת גם את המשימות שכבר נמסרו לתזמון בימות המשיח.
// שינוי ההגדרה המקומית לבדו אינו עוצר משימות שרצות על שרתי הספק.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const service = base44.asServiceRole;

    const body = await req.json().catch(() => ({}));
    const enabled = !!body.enabled;

    const existingRes = await service.entities.SystemSetting.filter({ key: SETTING_KEYS.GLOBAL_STOP }, { limit: 1 });
    const existing = (existingRes.items || [])[0] || null;
    if (existing) {
      await service.entities.SystemSetting.update(existing.id, { is_enabled: enabled });
    } else {
      await service.entities.SystemSetting.create({ key: SETTING_KEYS.GLOBAL_STOP, is_enabled: enabled });
    }

    // בהפעלת המתג — השבתת כל המשימות הפעילות בימות המשיח
    let disabled_tasks = [];
    if (enabled) {
      disabled_tasks = await disablePendingYemotTasks(service);
    }
    return Response.json({
      success: true,
      enabled,
      disabled_tasks,
      disabled_count: disabled_tasks.filter((d) => d.disabled).length,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}