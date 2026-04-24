/**
 * resetDailyPriceSync — מאפס את מצב הסנכרון היומי ומפעיל מחדש את האוטומציה
 * רץ כל יום ב-04:00 AM (Asia/Jerusalem)
 */

import { createClient } from 'npm:@base44/sdk@0.8.25';

const DAILY_SYNC_AUTOMATION_ID = '69dc9ebc7cdaab718aa3c574';

Deno.serve(async (req) => {
  const appId = Deno.env.get('BASE44_APP_ID');
  const serviceToken = (req.headers.get('base44-service-authorization') || '').replace('Bearer ', '').trim();

  const base44 = createClient({
    appId,
    apiUrl: 'https://app.base44.com',
    ...(serviceToken ? { serviceToken } : {})
  });

  try {
    // 1. מאפס את הסמן (cursor) לאפס
    const cursorRows = await base44.asServiceRole.entities.SystemSetting.filter({ key: 'dailyPriceSync_cursor' });
    if (cursorRows.length) {
      await base44.asServiceRole.entities.SystemSetting.update(cursorRows[0].id, { value: '0' });
    }

    // 2. מסיר את דגל "סיימתי להיום"
    const doneRows = await base44.asServiceRole.entities.SystemSetting.filter({ key: 'dailyPriceSync_done_date' });
    if (doneRows.length) {
      await base44.asServiceRole.entities.SystemSetting.update(doneRows[0].id, { value: '' });
    }

    // 3. מפעיל מחדש את האוטומציה של dailyPriceSync
    await base44.asServiceRole.automations.update(DAILY_SYNC_AUTOMATION_ID, { is_active: true });

    console.log('✅ resetDailyPriceSync: cursor אופס, האוטומציה הופעלה מחדש');
    return Response.json({ success: true, message: 'Daily price sync reset and automation re-enabled' });

  } catch (error) {
    console.error('Fatal:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
});