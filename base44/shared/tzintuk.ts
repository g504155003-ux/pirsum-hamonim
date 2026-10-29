export const CONNECTOR_ID = '6ad167cfe53c852bbc3415c6';
export const CALLER_ID = '083132324';
export const PILOT_LISTS = ['91001', '91002'];
export const REMINDER_MINUTES = [5, 10, 15, 20, 30, 45, 60, 90, 120];
export const MAX_PENDING_REMINDERS = 30;
export const DAILY_TZINTUK_CAP = 3;
export const DISPATCH_BATCH = 20;

// טלפוני בדיקה — אסורים בשליחת אמת ובאימות בעלות טלפון
export const TEST_PHONES = ['0501234567'];

export const SETTING_KEYS = {
  GLOBAL_STOP: 'tzintuk_global_stop',
  SIMULATION: 'tzintuk_simulation_mode',
  BILLING_STOP: 'tzintuk_billing_stop',
  SHABBAT_GEONAMEID: 'tzintuk_shabbat_geonameid',
  WINDOWS_SYNCED_AT: 'tzintuk_windows_synced_at',
  WINDOWS_COMPLETE: 'tzintuk_windows_complete',
  WINDOWS_ISSUES: 'tzintuk_windows_issues',
};

// תוקף מרבי לנתוני סנכרון חלונות שבת/חג — עדכון שבועי מתוזמן
export const WINDOWS_MAX_AGE_MS = 8 * 86400000;

export const JERUSALEM_TZ = 'Asia/Jerusalem';

// מחזיר "HH:MM" לפי Asia/Jerusalem — מטפל בשעון קיץ דרך אזור הזמן ולא בהיסט קבוע
export function jerusalemHHMM(iso) {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: JERUSALEM_TZ,
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  });
  return fmt.format(new Date(iso));
}

// חלון שקט שיכול להשתרע על פני חצות (למשל 22:00–07:00)
export function isInQuietHours(iso, quietStart, quietEnd) {
  if (!quietStart || !quietEnd) return false;
  const hm = jerusalemHHMM(iso);
  if (quietStart <= quietEnd) return hm >= quietStart && hm < quietEnd;
  return hm >= quietStart || hm < quietEnd;
}

export function isWithinWindow(iso, startsAt, endsAt) {
  const t = new Date(iso).getTime();
  return t >= new Date(startsAt).getTime() && t <= new Date(endsAt).getTime();
}

// הסרת ניקוד מכותרת עברית (עבור השוואת כותרות חגים מ-hebcal)
export function stripNiqqud(s) {
  return String(s || '').replace(/[\u0591-\u05C7]/g, '');
}

// ימים האסורים במלאכה בלבד (יום טוב בארץ) — לא חנוכה, פורים, ראש חודש או חול המועד
export function isYomTovTitle(rawTitle) {
  const t = stripNiqqud(rawTitle);
  if (!t) return false;
  if (t.startsWith('ערב')) return false;
  if (t.includes('חוה') || t.includes('הושענא') || t.includes('פסח שני')) return false;
  const prefixes = ['ראש השנה', 'יום כיפור', 'סוכות', 'שמיני עצרת', 'שמחת תורה', 'פסח', 'שבועות'];
  return prefixes.some((p) => t.startsWith(p));
}

// נרמול מספר טלפון ישראלי להשוואה (0501234567 / 972501234567 → 0501234567)
export function normalizePhoneIL(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('972') && d.length >= 10) return '0' + d.slice(3);
  return d;
}

// ===== מודול API נכנס (שיחה נכנסת לקו ימות המשיח) =====
export const IVR_MAX_ALERTS = 10; // מקסימום התראות במסגרת שיחה אחת
export const MAX_EVENT_DEFERRALS = 2; // עד שתי השהות (צינתוק נוסף) לאירוע אחד
export const DEFERRAL_MIN_MINUTES = 2;
export const DEFERRAL_MAX_MINUTES = 180;

// ניקוי תווי בקרה ומפרידי פרוטוקול ימות המשיח מטקסט אירוע, כולל ניקוד
export function sanitizeYemotText(s) {
  return String(s || '')
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/[#&|=*<>"'`\r\n\t\\]/g, ' ')
    // Yemot Text messages use dot and hyphen as protocol delimiters (official topic 56).
    .replace(/[.\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1600);
}