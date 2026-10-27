export const TZINTUK_NOTICE = 'הצינתוק מתוזמן מראש אצל ימות המשיח ונשלח לפי פרטי הפגישה שנשמרו באתר. שינויים או ביטולים שבוצעו ב-Google יתעדכנו לאחר כניסה לעמוד היומן וסנכרון מוצלח.';

export const REMINDER_STATUS_LABELS = {
  pending: 'תזכורת פעילה',
  claimed: 'בשליחה…',
  sent: 'בוצע אצל הספק',
  simulated: 'נשלח (הדמיה)',
  skipped_past: 'דולג — הפגישה עברה',
  skipped_blocked: 'דולג — זמן חסום (שבת/חג/שעות שקט)',
  skipped_disabled: 'דולג — השירות כבוי',
  cancelled: 'בוטל',
  unknown: 'תוצאה לא ידועה',
  failed: 'נכשל אצל הספק',
};

export const SYNC_STATE_LABELS = {
  ok: 'מאומת מול Google',
  unverified: 'טרם אומת מול Google',
  error: 'סנכרון נכשל',
};

export const YEMOT_SYNC_LABELS = {
  ok: 'תוזמן בימות המשיח',
  error: 'תזמון בימות נכשל',
  unknown: 'תזמון בימות לא אומת',
  disabled: 'הושבת בימות המשיח',
};

export const REMINDER_MINUTES = [5, 10, 15, 20, 30, 45, 60, 90, 120];