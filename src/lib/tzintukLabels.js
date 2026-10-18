export const TZINTUK_NOTICE = 'הצינתוק יישלח לפי פרטי הפגישה שנשמרו באתר. שינויים או ביטולים שבוצעו ב-Google יתעדכנו לאחר כניסה לעמוד היומן וסנכרון מוצלח.';

export const REMINDER_STATUS_LABELS = {
  pending: 'תזכורת פעילה',
  claimed: 'בשליחה…',
  sent: 'נשלח',
  simulated: 'נשלח (הדמיה)',
  skipped_past: 'דולג — הפגישה עברה',
  skipped_blocked: 'דולג — זמן חסום (שבת/חג/שעות שקט)',
  skipped_disabled: 'דולג — השירות כבוי',
  cancelled: 'בוטל',
  unknown: 'לא מוכרע — נדרשת בדיקה',
  failed: 'נכשל',
};

export const SYNC_STATE_LABELS = {
  ok: 'מאומת מול Google',
  unverified: 'טרם אומת מול Google',
  error: 'סנכרון נכשל',
};

export const REMINDER_MINUTES = [5, 10, 15, 20, 30, 45, 60, 90, 120];