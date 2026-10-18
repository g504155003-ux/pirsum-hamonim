export const CONNECTOR_ID = '6ad167cfe53c852bbc3415c6';
export const CALLER_ID = '083132324';
export const PILOT_LISTS = ['91001', '91002'];
export const REMINDER_MINUTES = [5, 10, 15, 20, 30, 45, 60, 90, 120];
export const MAX_PENDING_REMINDERS = 30;
export const DAILY_TZINTUK_CAP = 3;
export const DISPATCH_BATCH = 20;

export const SETTING_KEYS = {
  GLOBAL_STOP: 'tzintuk_global_stop',
  SIMULATION: 'tzintuk_simulation_mode',
  BILLING_STOP: 'tzintuk_billing_stop',
  SHABBAT_GEONAMEID: 'tzintuk_shabbat_geonameid',
};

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