// מודול המרה בין הלוח העברי הקבוע ללוח הגרגוריאני — זהה בלוגיקה שלו למודול השרת (base44/shared/hebrewCalendar.ts).
// חודשים עבריים: 1=ניסן, 2=אייר, 3=סיוון, 4=תמוז, 5=אב, 6=אלול, 7=תשרי, 8=חשוון, 9=כסלו, 10=טבת, 11=שבט, 12=אדר (אדר א' בשנה מעוברת), 13=אדר ב'.
// האלגוריתם מבוסס על חישוב המולדות והדחיות של הלוח העברי הקבוע, ומכויל למספר ימים מאז 1970-01-01 (UTC).

const EPOCH_OFFSET = 2092591;

export const HEBREW_MONTHS = [
    { value: 7, label: 'תשרי' },
    { value: 8, label: 'חשוון' },
    { value: 9, label: 'כסלו' },
    { value: 10, label: 'טבת' },
    { value: 11, label: 'שבט' },
    { value: 12, label: "אדר (אדר א')" },
    { value: 13, label: "אדר ב' (בשנה מעוברת)" },
    { value: 1, label: 'ניסן' },
    { value: 2, label: 'אייר' },
    { value: 3, label: 'סיוון' },
    { value: 4, label: 'תמוז' },
    { value: 5, label: 'אב' },
    { value: 6, label: 'אלול' }
];

export function getHebrewMonthLabel(month) {
    const found = HEBREW_MONTHS.find((m) => m.value === Number(month));
    return found ? found.label : '';
}

export function isHebrewLeapYear(year) {
    return ((year * 7 + 1) % 19) < 7;
}

function monthsInHebrewYear(year) {
    return isHebrewLeapYear(year) ? 13 : 12;
}

function hebrewCalendarElapsedDays(year) {
    const monthsElapsed = 235 * Math.floor((year - 1) / 19) + 12 * ((year - 1) % 19) + Math.floor((((year - 1) % 19) * 7 + 1) / 19);
    const partsElapsed = 204 + 793 * (monthsElapsed % 1080);
    const hoursElapsed = 11 + 12 * monthsElapsed + 793 * Math.floor(monthsElapsed / 1080) + Math.floor(partsElapsed / 1080);
    const day = 29 * monthsElapsed + Math.floor(hoursElapsed / 24);
    const parts = (hoursElapsed % 24) * 1080 + (partsElapsed % 1080);

    let alt = day;
    if (parts >= 19440) alt++; // דחיית מולד זקן
    if (alt % 7 === 2 && parts >= 16704 && !isHebrewLeapYear(year)) alt++; // ג"ט ר"ד — לא בשנה מעוברת
    if (alt % 7 === 1 && parts >= 648 && isHebrewLeapYear(year - 1)) alt++; // ב"טו ת"ק פ"ט — שנה שעברה מעוברת
    return alt;
}

function daysInHebrewYear(year) {
    return hebrewCalendarElapsedDays(year + 1) - hebrewCalendarElapsedDays(year);
}

export function daysInHebrewMonth(month, year) {
    if (month === 2 || month === 4 || month === 6 || month === 10 || month === 13) return 29;
    if (month === 12 && !isHebrewLeapYear(year)) return 29;
    if (month === 8 && daysInHebrewYear(year) % 10 !== 5) return 29; // חשוון חסר
    if (month === 9 && daysInHebrewYear(year) % 10 === 3) return 29; // כסלו חסר
    return 30;
}

// ממיר תאריך עברי (שנה, חודש, יום) למספר ימים מאז 1970-01-01 (UTC).
// בשנה שאינה מעוברת, אדר ב' (13) מחושב כאדר (12).
export function hebrewToEpochDays(year, month, day) {
    let m = month;
    if (m === 13 && !isHebrewLeapYear(year)) m = 12;
    let dayNum = day;
    if (m < 7) {
        for (let i = 7; i <= monthsInHebrewYear(year); i++) dayNum += daysInHebrewMonth(i, year);
        for (let i = 1; i < m; i++) dayNum += daysInHebrewMonth(i, year);
    } else {
        for (let i = 7; i < m; i++) dayNum += daysInHebrewMonth(i, year);
    }
    return dayNum + hebrewCalendarElapsedDays(year) - EPOCH_OFFSET;
}

// מחזיר את השנה העברית של תאריך לועזי נתון (מספר ימים מאז 1970-01-01).
export function hebrewYearForEpoch(epoch) {
    let year = Math.floor((epoch + EPOCH_OFFSET - 1) / 365.2468) + 1;
    while (hebrewToEpochDays(year, 7, 1) > epoch) year--;
    while (hebrewToEpochDays(year + 1, 7, 1) <= epoch) year++;
    return year;
}

export function epochToGregorianParts(epoch) {
    const d = new Date(epoch * 86400000);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
}

// מספר ימים מאז 1970-01-01 עבור Date בשעון ישראל (כמו שמוחזר מ-getIsraelNow).
export function hebrewEpochFromDate(d) {
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

// בדיקה האם יום נתון אסור בשליחה לפי רשומת חג עברי חוזר.
// ההמרה מתבצעת בזמן הבדיקה — תקפה תמיד לשנה הנוכחית. ערב החג = היום שלפני התאריך הלועזי המומר.
export function isHebrewYearlyRestricted(rule, epoch) {
    const month = Number(rule && rule.hebrew_month);
    const day = Number(rule && rule.hebrew_day);
    if (!month || !day) return false;
    const year = hebrewYearForEpoch(epoch);
    // בודק גם את השנה העברית הבאה — לטיפול בערב ראש השנה, שבו היום עצמו עוד בשנה הקודמת.
    for (const hy of [year, year + 1]) {
        const holidayEpoch = hebrewToEpochDays(hy, month, day);
        if (epoch === holidayEpoch) return true;
        if (rule.include_eve && epoch === holidayEpoch - 1) return true;
    }
    return false;
}

// מספר הימים המקסימלי בחודש עברי מסוים בשנה העברית הנוכחית — להגבלת בורר היום בטופס.
export function getMaxHebrewDay(month, israelNow) {
    const year = hebrewYearForEpoch(hebrewEpochFromDate(israelNow));
    const m = Number(month) === 13 && !isHebrewLeapYear(year) ? 12 : Number(month);
    return daysInHebrewMonth(m, year);
}

// ההמרה הלועזית של הרשומה בשנה העברית הנוכחית — לתצוגה בלוח הניהול.
export function getHebrewYearlyDisplay(rule, israelNow) {
    const month = Number(rule && rule.hebrew_month);
    const day = Number(rule && rule.hebrew_day);
    if (!month || !day) return null;
    const year = hebrewYearForEpoch(hebrewEpochFromDate(israelNow));
    const holidayEpoch = hebrewToEpochDays(year, month, day);
    return {
        year,
        holiday: epochToGregorianParts(holidayEpoch),
        eve: epochToGregorianParts(holidayEpoch - 1)
    };
}