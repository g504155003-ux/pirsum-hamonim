import { waitUntil } from 'base44:runtime';

/**
 * מדידת שיווק: רושם אירוע אנליטיקה של הפלטפורמה מתוך פונקציית שרת.
 * ה-SDK צובר אירועים ושולח אותם ב-batch מושהה, לכן מחזיקים את ה-Worker פעיל
 * זמן קצר אחרי התשובה כדי שהאירוע יישלח בפועל.
 * מדידה אינה קריטית לזרימה — תקלה בה לא מפילה את הבקשה.
 */
export function trackMarketingEvent(
  base44: { analytics: { track: (params: { eventName: string; properties: Record<string, unknown> }) => void } },
  eventName: string,
  properties: Record<string, string | number | boolean | null> = {},
): void {
  try {
    base44.analytics.track({ eventName, properties });
    waitUntil(new Promise((resolve) => setTimeout(resolve, 1500)));
  } catch (_) {
    // אין מדידה — ממשיכים כרגיל
  }
}