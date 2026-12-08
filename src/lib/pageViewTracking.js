import { base44 } from '@/api/base44Client';

// רישום צפייה בכל מעבר עמוד — רק לאחר שהגולש אישר עוגיות אנליטיות.

const CONSENT_KEY = 'pirsum_hamonim_cookie_consent';
const VISITOR_KEY = 'ph_visitor_key';
const SESSION_KEY = 'ph_session_key';

export function hasAnalyticsConsent() {
  try {
    return localStorage.getItem(CONSENT_KEY) === 'accepted';
  } catch (_) {
    return false;
  }
}

function readKey(storage, name) {
  try {
    let value = storage.getItem(name);
    if (!value) {
      value = crypto.randomUUID();
      storage.setItem(name, value);
    }
    return value;
  } catch (_) {
    return crypto.randomUUID();
  }
}

let lastPath = null;

export function recordPageView(path) {
  if (!hasAnalyticsConsent()) return;
  if (!path || path === lastPath) return;
  lastPath = path;

  const payload = {
    path,
    visitorKey: readKey(localStorage, VISITOR_KEY),
    sessionKey: readKey(sessionStorage, SESSION_KEY),
    referrer: typeof document !== 'undefined' ? document.referrer || null : null,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || null,
  };

  base44.functions.invoke('recordPageView', payload).catch(() => {});
}