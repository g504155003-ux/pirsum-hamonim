import { isHebrewYearlyRestricted } from '@/lib/hebrewCalendar';

// לוגיקת ימי איסור שליחה לצד הלקוח — זהה בלוגיקה שלה למודול השרת (base44/shared/sendRestrictions.ts).
// סוגי איסור: weekday (יום קבוע בשבוע), once (תאריך חד-פעמי), yearly (חוזר מדי שנה לפי חודש-יום לועזי), hebrew_yearly (חג חוזר לפי תאריך עברי).

export const WEEKDAYS = [
    { value: 0, label: 'ראשון' },
    { value: 1, label: 'שני' },
    { value: 2, label: 'שלישי' },
    { value: 3, label: 'רביעי' },
    { value: 4, label: 'חמישי' },
    { value: 5, label: 'שישי' },
    { value: 6, label: 'שבת' }
];

export function getIsraelNow() {
    return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' }));
}

function getParts(d) {
    const y = d.getFullYear();
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const m = String(month).padStart(2, '0');
    return {
        todayStr: `${y}-${m}-${String(day).padStart(2, '0')}`,
        monthDay: `${m}-${String(day).padStart(2, '0')}`,
        weekday: d.getDay(),
        epochDays: Math.floor(Date.UTC(y, month - 1, day) / 86400000)
    };
}

export function isDateRestricted(rules, date) {
    const parts = getParts(date);
    for (const r of rules || []) {
        const type = r.restriction_type || (r.is_recurring ? 'yearly' : 'once');
        if (type === 'weekday') {
            if (Number(r.weekday) === parts.weekday) return true;
        } else if (type === 'yearly') {
            if (r.date && String(r.date).slice(5) === parts.monthDay) return true;
        } else if (type === 'hebrew_yearly') {
            if (isHebrewYearlyRestricted(r, parts.epochDays)) return true;
        } else {
            if (r.date === parts.todayStr) return true;
        }
    }
    return false;
}

export function isRestrictedToday(rules) {
    return isDateRestricted(rules, getIsraelNow());
}

// התאריך הבא שבו השליחה מותרת — אם היום מותר, מחזיר את היום.
export function getNextAllowedDate(rules) {
    let d = getIsraelNow();
    for (let i = 0; i < 60; i++) {
        if (!isDateRestricted(rules, d)) return d;
        d = new Date(d.getTime() + 24 * 60 * 60 * 1000);
    }
    return d;
}