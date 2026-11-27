// עזרים משותפים לשעות פתיחה ושירות

export const DAYS = [
  { key: 'sunday', label: 'ראשון' },
  { key: 'monday', label: 'שני' },
  { key: 'tuesday', label: 'שלישי' },
  { key: 'wednesday', label: 'רביעי' },
  { key: 'thursday', label: 'חמישי' },
  { key: 'friday', label: 'שישי' },
  { key: 'saturday', label: 'שבת' },
];

const SCHEMA_DAY = {
  sunday: 'Sunday', monday: 'Monday', tuesday: 'Tuesday',
  wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday',
};

export const DEFAULT_OPENING_HOURS = {
  sunday: [{ open: '08:00', close: '17:00' }],
  monday: [{ open: '08:00', close: '17:00' }],
  tuesday: [{ open: '08:00', close: '17:00' }],
  wednesday: [{ open: '08:00', close: '17:00' }],
  thursday: [{ open: '08:00', close: '17:00' }],
  friday: [{ open: '08:00', close: '13:00' }],
  saturday: [],
};

// ממיר כל פורמט (ישן מחרוזת / חדש מערך / חסר) למבנה מערך תקין
export function normalizeOpeningHours(raw) {
  const result = {};
  for (const d of DAYS) {
    const val = raw?.[d.key];
    if (Array.isArray(val)) {
      result[d.key] = val
        .filter((r) => r && r.open && r.close)
        .slice(0, 2)
        .map((r) => ({ open: r.open, close: r.close }));
    } else if (typeof val === 'string' && val.trim()) {
      const parts = val.split(/[-–,]/).map((s) => s.trim()).filter(Boolean);
      result[d.key] = parts.length === 2 ? [{ open: parts[0], close: parts[1] }] : [];
    } else {
      result[d.key] = [];
    }
  }
  return result;
}

export function getOpeningHours(business) {
  if (!business?.opening_hours) return null;
  return normalizeOpeningHours(business.opening_hours);
}

export function hasOpeningHours(business) {
  const oh = getOpeningHours(business);
  if (!oh) return false;
  return Object.values(oh).some((ranges) => Array.isArray(ranges) && ranges.length > 0);
}

const DAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const toMinutes = (time) => {
  const [h, m] = String(time || '').split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
};

// ממיר טווחי שעות לדקות. שעת סגירה 00:00 נחשבת סוף היום (24:00),
// וטווח ששעת הסיום שלו אינה אחרי שעת הפתיחה נחשב חוצה חצות וממשיך ליום הבא.
function toSpans(ranges) {
  return (ranges || []).map((r) => {
    const start = toMinutes(r.open);
    let end = toMinutes(r.close);
    if (end === 0) end = 1440;
    if (end <= start) end += 1440;
    return { start, end };
  });
}

// מחזיר 'open' | 'closed'
export function getOpenStatus(openingHours, now = new Date()) {
  const oh = normalizeOpeningHours(openingHours);
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const todayIndex = now.getDay();

  for (const { start, end } of toSpans(oh[DAY_KEYS[todayIndex]])) {
    if (minutesNow >= start && minutesNow < end) return 'open';
  }

  // טווח מאתמול שחוצה חצות וממשיך לתוך היום הנוכחי
  const yesterdayIndex = (todayIndex + 6) % 7;
  for (const { end } of toSpans(oh[DAY_KEYS[yesterdayIndex]])) {
    if (end > 1440 && minutesNow < end - 1440) return 'open';
  }

  return 'closed';
}

export function formatRanges(ranges) {
  if (!ranges || ranges.length === 0) return 'סגור';
  return ranges.map((r) => `${r.open}–${r.close}`).join(', ');
}

// בונה מערך OpeningHoursSpecification לפי Schema.org
export function buildOpeningHoursSchema(openingHours) {
  const oh = normalizeOpeningHours(openingHours);
  const specs = [];
  for (const d of DAYS) {
    for (const r of oh[d.key] || []) {
      specs.push({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: SCHEMA_DAY[d.key],
        opens: r.open,
        closes: r.close,
      });
    }
  }
  return specs;
}