import { useEffect, useState } from 'react';
import { REMINDER_MINUTES } from '@/lib/tzintukLabels';

export const MIN_REMINDER_LEAD = Math.min(...REMINDER_MINUTES);

// מחזיר את הזמן שנותר עד הפגישה ואת זמני ההתראה שעדיין אפשריים בפועל
// (זמן התראה שווה או ארוך מהזמן שנותר היה יוצר מועד שליחה שכבר עבר)
export function getReminderWindow(startValue, nowMs = Date.now()) {
  const startMs = startValue ? new Date(startValue).getTime() : NaN;
  if (!Number.isFinite(startMs)) {
    return { eventStart: null, minutesLeft: null, options: [] };
  }
  const remainingMs = startMs - nowMs;
  const minutesLeft = Math.max(0, Math.floor(remainingMs / 60000));
  const options = REMINDER_MINUTES.filter((m) => m * 60000 < remainingMs);
  return { eventStart: new Date(startMs), minutesLeft, options };
}

// שעון חי — מתעדכן כל שנייה כשהחלון פתוח, כדי שהזמן שנותר יהיה מדויק
export function useNow(active) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}