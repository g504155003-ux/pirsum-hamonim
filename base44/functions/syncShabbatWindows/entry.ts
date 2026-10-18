import { createClientFromRequest } from 'npm:@base44/sdk@0.8.53';
import { SETTING_KEYS } from '../../shared/tzintuk.ts';

const DEFAULT_GEONAMEID = '281184'; // ירושלים

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const service = base44.asServiceRole;

    // עיר לזמני שבת — מוגדרת על ידי מנהל, ברירת מחדל ירושלים
    const gidRes = await service.entities.SystemSetting.filter({ key: SETTING_KEYS.SHABBAT_GEONAMEID }, { limit: 1 });
    let geonameid = ((gidRes.items || [])[0] || {}).value || null;
    if (!geonameid) {
      const created = await service.entities.SystemSetting.create({
        key: SETTING_KEYS.SHABBAT_GEONAMEID, value: DEFAULT_GEONAMEID,
        description: 'Geonameid של העיר לזמני שבת וחגים (ברירת מחדל: 281184 = ירושלים)',
      });
      geonameid = (created && created.value) || DEFAULT_GEONAMEID;
    }

    const windows = [];

    // זמני שבת (הדלקה → הבדלה) — השבת הקרובה; ה-workflow השבועי מרענן מדי שבוע
    const sabbRes = await fetch(`https://www.hebcal.com/shabbat?cfg=json&geonameid=${encodeURIComponent(geonameid)}`, { signal: AbortSignal.timeout(10000) });
    if (sabbRes.ok) {
      const sData = await sabbRes.json();
      const candles = (sData.items || []).find((i) => i.category === 'candles');
      const havdalah = (sData.items || []).find((i) => i.category === 'havdalah');
      if (candles && havdalah && candles.date && havdalah.date) {
        const nowMs = Date.now();
        const startMs = new Date(candles.date).getTime();
        const endMs = new Date(havdalah.date).getTime();
        // להשמיט שבת שכבר עברה
        if (isFinite(startMs) && isFinite(endMs) && endMs > nowMs) {
          windows.push({
            source: 'hebcal', title: 'שבת',
            starts_at: candles.date, ends_at: havdalah.date,
            city: (sData.location && sData.location.title) || null,
          });
        }
      }
    }

    // חגים גדולים (לוח ישראל) — חסימת יום החג האזרחי כולל ערב החג
    const holRes = await fetch('https://www.hebcal.com/hebcal?v=1&cfg=json&year=now&maj=on&min=on&mod=on&nx=on&c=off&lg=he&m=0&s=off&i=on', { signal: AbortSignal.timeout(10000) });
    if (holRes.ok) {
      const hData = await holRes.json();
      const todayDate = new Date().toISOString().slice(0, 10);
      (hData.items || []).forEach((i) => {
        if (i.category === 'holiday' && i.subcat === 'major' && i.date && /^\d{4}-\d{2}-\d{2}$/.test(i.date) && i.date >= todayDate) {
          windows.push({
            source: 'hebcal', title: i.title || 'חג',
            starts_at: `${i.date}T00:00:00+02:00`,
            ends_at: `${i.date}T23:59:59+02:00`,
            city: null,
          });
        }
      });
    }

    if (!windows.length) {
      return Response.json({ success: false, error: 'לא התקבלו חלונות מ-hebcal' }, { status: 502 });
    }

    // החלפת החלונות העתידיים מ-hebcal בעדכוניים (רשומות ידניות של מנהל נשמרות)
    const nowISO = new Date().toISOString();
    await service.entities.TzintukBlockedWindow.deleteMany({ source: 'hebcal', starts_at: { $gte: nowISO } });
    const created = await service.entities.TzintukBlockedWindow.bulkCreate(windows);

    return Response.json({ success: true, created: (created.length !== undefined ? created.length : windows.length), windows });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}