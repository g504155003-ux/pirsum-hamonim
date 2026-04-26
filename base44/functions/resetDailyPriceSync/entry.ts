/**
 * resetDailyPriceSync — מאפס את מצב הסנכרון היומי
 * רץ כל יום ב-04:00 AM (Asia/Jerusalem)
 * 
 * הפעלת האוטומציה מחדש נעשית ידנית (ה-SDK אינו תומך בניהול אוטומציות).
 * הפונקציה מאפסת cursor ו-done_date בלבד — מספיק לסנכרון הבא להתחיל מחדש.
 */

import { createClientFromRequest } from 'npm:@base44/sdk@latest';

Deno.serve(async (req) => {
  const base44 = createClientFromRequest(req);

  try {
    // 1. מאפס את הסמן (cursor) לאפס
    const cursorRows = await base44.asServiceRole.entities.SystemSetting.filter({ key: 'dailyPriceSync_cursor' });
    if (cursorRows.length) {
      await base44.asServiceRole.entities.SystemSetting.update(cursorRows[0].id, { value: '0' });
    } else {
      await base44.asServiceRole.entities.SystemSetting.create({ key: 'dailyPriceSync_cursor', value: '0' });
    }

    // 2. מסיר את דגל "סיימתי להיום"
    const doneRows = await base44.asServiceRole.entities.SystemSetting.filter({ key: 'dailyPriceSync_done_date' });
    if (doneRows.length) {
      await base44.asServiceRole.entities.SystemSetting.update(doneRows[0].id, { value: '' });
    }

    console.log('✅ resetDailyPriceSync: cursor אופס, done_date נוקה — הסנכרון מוכן להתחיל מחדש');
    return Response.json({ success: true, message: 'Daily price sync state reset successfully' });

  } catch (error) {
    console.error('Fatal:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});