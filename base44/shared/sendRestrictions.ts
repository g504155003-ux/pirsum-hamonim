// מודול מרכזי לבדיקת ימי איסור שליחה של מיילים אוטומטיים.
// מקור האמת: ישות RestrictedDate — ארבעה סוגי איסור:
//   weekday       — יום קבוע בשבוע (0=ראשון ... 5=שישי, 6=שבת)
//   once          — תאריך חד-פעמי (השוואה מלאה YYYY-MM-DD)
//   yearly        — תאריך חוזר מדי שנה (השוואה לפי חודש-יום MM-DD בלבד)
//   hebrew_yearly — חג חוזר לפי תאריך עברי (מומר אוטומטית לתאריך הלועזי של אותה שנה, כולל ערב חג אופציונלי)
// כל הזמנים נחשבים בשעון ישראל (Asia/Jerusalem).

export function getIsraelNow(): Date {
    return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' }));
}

export function getDateParts(d: Date) {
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

// ——— המרת לוח עברי קבוע ללוח גרגוריאני ———
// חודשים עבריים: 1=ניסן ... 11=שבט, 12=אדר (אדר א' בשנה מעוברת), 13=אדר ב' (בשנה רגילה מחושב כאדר).
// מכויל למספר ימים מאז 1970-01-01 (UTC). זהה בלוגיקה שלו לספריית הצד-לקוח (src/lib/hebrewCalendar.js).
const HEBREW_EPOCH_OFFSET = 2092591;

function isHebrewLeapYear(year: number): boolean {
    return ((year * 7 + 1) % 19) < 7;
}

function monthsInHebrewYear(year: number): number {
    return isHebrewLeapYear(year) ? 13 : 12;
}

function hebrewCalendarElapsedDays(year: number): number {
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

function daysInHebrewYear(year: number): number {
    return hebrewCalendarElapsedDays(year + 1) - hebrewCalendarElapsedDays(year);
}

function daysInHebrewMonth(month: number, year: number): number {
    if (month === 2 || month === 4 || month === 6 || month === 10 || month === 13) return 29;
    if (month === 12 && !isHebrewLeapYear(year)) return 29;
    if (month === 8 && daysInHebrewYear(year) % 10 !== 5) return 29; // חשוון חסר
    if (month === 9 && daysInHebrewYear(year) % 10 === 3) return 29; // כסלו חסר
    return 30;
}

// ממיר תאריך עברי (שנה, חודש, יום) למספר ימים מאז 1970-01-01 (UTC).
export function hebrewToEpochDays(year: number, month: number, day: number): number {
    let m = month;
    if (m === 13 && !isHebrewLeapYear(year)) m = 12;
    let dayNum = day;
    if (m < 7) {
        for (let i = 7; i <= monthsInHebrewYear(year); i++) dayNum += daysInHebrewMonth(i, year);
        for (let i = 1; i < m; i++) dayNum += daysInHebrewMonth(i, year);
    } else {
        for (let i = 7; i < m; i++) dayNum += daysInHebrewMonth(i, year);
    }
    return dayNum + hebrewCalendarElapsedDays(year) - HEBREW_EPOCH_OFFSET;
}

// מחזיר את השנה העברית של תאריך לועזי נתון (מספר ימים מאז 1970-01-01).
export function hebrewYearForEpoch(epoch: number): number {
    let year = Math.floor((epoch + HEBREW_EPOCH_OFFSET - 1) / 365.2468) + 1;
    while (hebrewToEpochDays(year, 7, 1) > epoch) year--;
    while (hebrewToEpochDays(year + 1, 7, 1) <= epoch) year++;
    return year;
}

// בדיקה האם יום נתון אסור בשליחה לפי רשומת חג עברי חוזר.
// ההמרה מתבצעת בזמן הבדיקה — תקפה תמיד לשנה הנוכחית. ערב החג = היום שלפני התאריך הלועזי המומר.
export function isHebrewYearlyRestricted(rule: any, epoch: number): boolean {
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

// בדיקה טהורה — משמשת גם את פונקציות השרת וזהה בלוגיקה שלה לספריית הצד-לקוח (src/lib/sendRestrictions.js).
// תומכת גם ברשומות ישנות ללא restriction_type (is_recurring → yearly, אחרת → once).
export function isRestrictedByRules(rules: any[], parts: ReturnType<typeof getDateParts>): boolean {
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

// בדיקה מרכזית לפונקציות שליחה אוטומטיות.
// בכישלון הבדיקה עצמה מוחזר false — כשל טכני לא חוסם שליחה.
export async function isSendRestrictedToday(base44: any): Promise<boolean> {
    try {
        const rules = await base44.asServiceRole.entities.RestrictedDate.list();
        return isRestrictedByRules(rules || [], getDateParts(getIsraelNow()));
    } catch (e) {
        console.error('Failed to check send restrictions:', e);
        return false;
    }
}