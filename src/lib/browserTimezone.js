// אזור הזמן של הדפדפן — משמש לזיהוי גולשים מישראל ברישום לחיצות
export function browserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  } catch (_) {
    return null;
  }
}
