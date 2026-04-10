/**
 * getSyncDashboardData
 * מחזיר נתוני דשבורד לעמוד ניהול סנכרון שופרסל
 */
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const APP_HOST = 'app--68bc9c6dd094981d49282e0d.base44.app';

Deno.serve(async (req) => {
  const bodyText = await req.text().catch(() => '{}');
  const cleanHeaders = new Headers();
  for (const [key, val] of req.headers.entries()) {
    const k = key.toLowerCase();
    if (k.includes('token') || k.includes('auth') || k.includes('service') || k.includes('base44')) {
      cleanHeaders.set(key, val);
    }
  }
  cleanHeaders.set('host', APP_HOST);
  cleanHeaders.set('x-forwarded-host', APP_HOST);
  cleanHeaders.set('content-type', 'application/json');

  const fixedReq = new Request(`https://${APP_HOST}/`, {
    method: req.method,
    headers: cleanHeaders,
    body: bodyText || null,
  });
  const base44 = createClientFromRequest(fixedReq);

  try {
    const user = await base44.auth.me();
    if (user?.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    // שליפת כל הסניפים
    const branches = await base44.asServiceRole.entities.GroceryBranch.filter(
      { chain_id: 'shufersal', is_active: true }, 'branch_id', 1000
    );

    // שליפת cursor
    const cursorRows = await base44.asServiceRole.entities.SystemSetting.filter({ key: 'shufersal_sync_cursor' });
    const cursor = cursorRows?.[0]?.value || null;
    const cursorIdx = cursor ? branches.findIndex(b => b.branch_id === cursor) : -1;

    // סטטיסטיקות
    const now = Date.now();
    const DAY = 86400000;
    let syncedToday = 0, stale3days = 0, stale7days = 0, neverSynced = 0, totalProducts = 0;

    for (const b of branches) {
      totalProducts += b.product_count || 0;
      if (!b.last_price_update) { neverSynced++; continue; }
      const age = now - new Date(b.last_price_update).getTime();
      if (age < DAY) syncedToday++;
      else if (age > 7 * DAY) stale7days++;
      else if (age > 3 * DAY) stale3days++;
    }

    // לוגים אחרונים
    const logs = await base44.asServiceRole.entities.GrocerySyncLog.list('-created_date', 20);

    return Response.json({
      branches,
      cursor,
      cursor_idx: cursorIdx,
      stats: {
        total: branches.length,
        synced_today: syncedToday,
        stale_3days: stale3days,
        stale_7days: stale7days,
        never_synced: neverSynced,
        total_products: totalProducts,
      },
      recent_logs: logs,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});