import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { FOREIGN_COUNTRY } from '../../shared/geoCountry.ts';

// דוח תנועה אמיתית — סופר בנפרד מבקרים אמיתיים ובוטים, לפי יום (שעון ישראל).

const DAY_MS = 24 * 60 * 60 * 1000;
const IL_TZ = 'Asia/Jerusalem';
const PAGE_SIZE = 500;
const MAX_PAGES = 60;

function dayKey(value) {
  try {
    return new Date(value).toLocaleDateString('sv-SE', { timeZone: IL_TZ });
  } catch (_) {
    return String(value || '').slice(0, 10);
  }
}

// קוד מדינה אחר (US) נרשם עד 1.1.2027 לפי מיקום השרת ולא לפי הגולש, ולכן אינו אמין
function countryGroup(country) {
  if (country === 'IL') return 'IL';
  if (country === FOREIGN_COUNTRY) return 'חו"ל';
  return 'לא זוהה';
}

function addToSetMap(map, key, value) {
  if (!key) return;
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(value);
}

function toSortedList(map, limit) {
  return [...map.entries()]
    .map(([key, set]) => ({ key, visitors: set.size }))
    .sort((a, b) => b.visitors - a.visitors)
    .slice(0, limit);
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const days = [7, 14, 30].includes(Number(body.days)) ? Number(body.days) : 14;
    const startIso = new Date(Date.now() - days * DAY_MS).toISOString();

    const dailyMap = new Map();
    for (let i = days - 1; i >= 0; i -= 1) {
      const day = new Date(Date.now() - i * DAY_MS).toLocaleDateString('sv-SE', { timeZone: IL_TZ });
      dailyMap.set(day, { day, humanViews: 0, humanVisitors: new Set(), botHits: 0, botVisitors: new Set() });
    }

    const countries = new Map();
    const devices = new Map();
    const allHumanVisitors = new Set();
    const allBotVisitors = new Set();

    let cursor = null;
    let pages = 0;
    let scanned = 0;

    while (pages < MAX_PAGES) {
      const options = { sort: '-occurred_at', limit: PAGE_SIZE };
      if (cursor) options.cursor = cursor;
      const page = await base44.asServiceRole.entities.SitePageView.filter({ occurred_at: { $gte: startIso } }, options);
      const items = page?.items || [];
      scanned += items.length;

      for (const item of items) {
        const bucket = dailyMap.get(dayKey(item.occurred_at || item.created_date));
        const visitor = item.visitor_key || 'unknown';
        if (item.is_bot) {
          if (bucket) {
            bucket.botHits += 1;
            bucket.botVisitors.add(visitor);
          }
          allBotVisitors.add(visitor);
          continue;
        }
        if (bucket) {
          bucket.humanViews += 1;
          bucket.humanVisitors.add(visitor);
        }
        allHumanVisitors.add(visitor);
        addToSetMap(countries, countryGroup(item.country), visitor);
        addToSetMap(devices, item.device_type || 'unknown', visitor);
      }

      pages += 1;
      if (!page?.has_more || !page?.next_cursor) break;
      cursor = page.next_cursor;
    }

    const daily = [...dailyMap.values()].map((b) => ({
      day: b.day,
      humanViews: b.humanViews,
      humanVisitors: b.humanVisitors.size,
      botHits: b.botHits,
      botVisitors: b.botVisitors.size,
    }));

    const totals = daily.reduce(
      (acc, d) => ({
        humanViews: acc.humanViews + d.humanViews,
        botHits: acc.botHits + d.botHits,
      }),
      { humanViews: 0, botHits: 0 },
    );

    return Response.json({
      ok: true,
      days,
      scanned,
      truncated: pages >= MAX_PAGES,
      daily,
      totals: {
        ...totals,
        humanVisitors: allHumanVisitors.size,
        botVisitors: allBotVisitors.size,
        botShare: totals.humanViews + totals.botHits > 0
          ? Math.round((totals.botHits / (totals.humanViews + totals.botHits)) * 100)
          : 0,
      },
      countries: toSortedList(countries, 12),
      devices: toSortedList(devices, 6),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}