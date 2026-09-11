// מודול מרכזי לבדיקת ימי איסור שליחה של מיילים אוטומטיים.
// מקור האמת: ישות RestrictedDate — שלושה סוגי איסור:
//   weekday — יום קבוע בשבוע (0=ראשון ... 5=שישי, 6=שבת)
//   once    — תאריך חד-פעמי (השוואה מלאה YYYY-MM-DD)
//   yearly  — תאריך חוזר מדי שנה (השוואה לפי חודש-יום MM-DD בלבד)
// כל הזמנים נחשבים בשעון ישראל (Asia/Jerusalem).

export function getIsraelNow(): Date {
    return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jerusalem' }));
}

export function getDateParts(d: Date) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return {
        todayStr: `${y}-${m}-${day}`,
        monthDay: `${m}-${day}`,
        weekday: d.getDay()
    };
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