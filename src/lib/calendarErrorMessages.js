// תרגום שגיאות טכניות (קודי HTTP, JSON של Google, כשלי רשת) להודעות ברורות בעברית
const DEFAULT_FALLBACK = 'הפעולה נכשלה. נסה שוב בעוד רגע.';

const CONNECT_HINT = 'פג תוקף החיבור ליומן Google. יש להתחבר מחדש ליומן ולנסות שוב.';
const NETWORK_HINT = 'החיבור נקטע לפני שהפעולה הושלמה. בדוק את חיבור האינטרנט ונסה שוב.';
const TIMEOUT_HINT = 'הבקשה לא הסתיימה בזמן. נסה שוב בעוד רגע.';

const STATUS_MESSAGES = {
  400: 'הבקשה נדחתה על ידי השרת בלי פירוט. נסה שוב בעוד רגע.',
  401: CONNECT_HINT,
  403: 'אין הרשאה לביצוע הפעולה ביומן Google. יש להתחבר מחדש ליומן ולאשר את ההרשאות.',
  404: 'האירוע לא נמצא ב-Google — ייתכן שנמחק. רענן את היומן ונסה שוב.',
  409: 'האירוע השתנה או כבר קיים ב-Google. רענן את היומן ונסה שוב.',
  412: 'האירוע השתנה ב-Google מאז שנטען. רענן את היומן ונסה שוב.',
  429: 'בוצעו יותר מדי פניות בזמן קצר. המתן דקה ונסה שוב.',
  500: 'אירעה תקלה זמנית בשרת. נסה שוב בעוד רגע.',
  502: 'לא התקבלה תשובה מ-Google. נסה שוב בעוד רגע.',
  503: 'שירות היומן של Google אינו זמין כרגע. נסה שוב מאוחר יותר.',
  504: 'Google לא השיב בזמן. נסה שוב בעוד רגע.',
};

const HEBREW = /[\u0590-\u05EA]/;

// ההודעה הספציפית שהשרת החזיר (axios שם אותה ב-response.data) — קודמת לכל הודעה כללית
const pickServerMessage = (raw) => {
  if (raw == null) return '';
  if (typeof raw === 'string') return raw.trim();

  const bodies = [raw?.response?.data, raw?.data, raw?.body];
  for (const body of bodies) {
    if (!body) continue;
    if (typeof body === 'string' && body.trim()) return body.trim();
    if (typeof body === 'object') {
      const inner = body.error ?? body.message ?? body.error_description;
      if (typeof inner === 'string' && inner.trim()) return inner.trim();
      if (inner && typeof inner === 'object' && typeof inner.message === 'string' && inner.message.trim()) {
        return inner.message.trim();
      }
    }
  }
  return String(raw.message || raw.error || '').trim();
};

const normalize = (raw) => pickServerMessage(raw);

// מחלץ את הודעת השגיאה מתוך גוף JSON של Google / השרת
const extractJsonError = (text) => {
  const start = text.indexOf('{');
  if (start === -1) return null;
  try {
    const parsed = JSON.parse(text.slice(start));
    const err = parsed?.error;
    if (typeof err === 'string') return err.trim() || null;
    if (err && typeof err === 'object') return String(err.message || '').trim() || null;
    return String(parsed?.message || '').trim() || null;
  } catch {
    return null;
  }
};

// מסיר קודים טכניים וגושי JSON שנדבקו להודעה
const stripTechnical = (text) => text
  .split('{')[0]
  .replace(/`[^`]*`/g, '')
  .replace(/google calendar api\s*\d{3}\s*:?/gi, '')
  .replace(/\((4\d{2}|5\d{2})\)/g, '')
  .replace(/\b(4\d{2}|5\d{2})\b/g, '')
  .replace(/[:\s–-]+$/g, '')
  .trim();

const translateKnown = (text) => {
  const t = String(text || '').trim();
  if (!t) return null;

  if (/failed to fetch|networkerror|network error|load failed|fetch failed|econnreset/i.test(t)) return NETWORK_HINT;
  if (/timeout|timed out|etimedout|aborted|deadline/i.test(t)) return TIMEOUT_HINT;
  if (/unauthorized|unauthenticated|invalid_grant|invalid_token|invalid credentials|token has been expired|revoked|not connected|no connection/i.test(t)) return CONNECT_HINT;

  if (HEBREW.test(t)) return stripTechnical(t) || null;
  return null;
};

export function friendlyCalendarError(raw, fallback = DEFAULT_FALLBACK) {
  const text = normalize(raw);
  const rawAll = [
    typeof raw === 'string' ? raw : raw?.message,
    raw?.response?.status,
    raw?.response?.data ? JSON.stringify(raw.response.data) : '',
    text,
  ].filter(Boolean).join(' ');
  if (!text && !rawAll.trim()) return fallback;

  const statusMatch = rawAll.match(/\b(4\d{2}|5\d{2})\b/);
  const byStatus = statusMatch ? STATUS_MESSAGES[Number(statusMatch[1])] : null;

  const inner = extractJsonError(text);
  if (inner && inner !== text) {
    const resolved = translateKnown(inner);
    if (resolved) return resolved;
  }

  const direct = translateKnown(text);
  if (direct) return direct;

  if (byStatus) return byStatus;

  return fallback;
}