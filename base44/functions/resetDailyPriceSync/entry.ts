/**
 * resetDailyPriceSync — מאפס cursor ודגל "סיימתי להיום"
 * רץ כל יום ב-04:00 AM (Asia/Jerusalem) כדי לאפשר ריצה חדשה
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

const log = (level, msg, data) => {
  const prefix = `[resetDailyPriceSync]`;
  const line = data ? `${prefix} ${msg} | ${JSON.stringify(data)}` : `${prefix} ${msg}`;
  if (level === 'error') console.error(line);
  else console.log(line);
};

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);

  try {
    // 1. מאפס cursor לאפס
    const cursorRows = await base44.asServiceRole.entities.SystemSetting.filter({ key: 'dailyPriceSync_cursor' });
    if (cursorRows.length) {
      await base44.asServiceRole.entities.SystemSetting.update(cursorRows[0].id, { value: '0' });
      log('info', 'cursor אופס ל-0');
    } else {
      await base44.asServiceRole.entities.SystemSetting.create({ key: 'dailyPriceSync_cursor', value: '0' });
      log('info', 'cursor נוצר ב-0');
    }

    // 2. מסיר את דגל "סיימתי להיום"
    const doneRows = await base44.asServiceRole.entities.SystemSetting.filter({ key: 'dailyPriceSync_done_date' });
    if (doneRows.length) {
      await base44.asServiceRole.entities.SystemSetting.update(doneRows[0].id, { value: '' });
      log('info', 'דגל dailyPriceSync_done_date נוקה');
    }

    log('info', 'reset הושלם בהצלחה — המחזור היומי מוכן להתחיל');
    return Response.json({ success: true, message: 'Daily price sync reset complete' });

  } catch (error) {
    log('error', 'שגיאה קריטית ב-reset', { error: error.message });
    return Response.json({ error: error.message }, { status: 500 });
  }
});