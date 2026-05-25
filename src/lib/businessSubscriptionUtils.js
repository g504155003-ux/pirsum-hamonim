import { addDays, differenceInDays } from 'date-fns';

/**
 * חישוב אחיד של תאריך סיום המנוי לעסק.
 * הלוגיקה זהה לזו שמוצגת בכרטיסיית העסק (getBusinessStatus):
 * - פרמיום ששילם: payment_date + payment_months
 * - קהילתי: current_month_start_date + (חודשים שנצברו * 30) + 1 יום
 *   כאשר "חודשים שנצברו" = רשומות recipients_history מאז current_month_start_date / 7
 *
 * הוספת חודש מתנה מוסיפה 7 רשומות gift מאותו תאריך כמו current_month_start_date החדש,
 * ולכן עובדת בדיוק כמו שליחת 7 מיילים פרסומיים.
 */
export function getBusinessMonthEnd(business) {
    if (!business?.current_month_start_date && !(business?.payment_plan === 'premium' && business?.payment_status === 'paid')) {
        return null;
    }

    // עסק פרמיום ששילם
    if (business.payment_plan === 'premium' && business.payment_status === 'paid' && business.payment_date && business.payment_months) {
        const d = new Date(business.payment_date);
        d.setMonth(d.getMonth() + parseInt(business.payment_months));
        return d;
    }

    // עסק קהילתי - סינון לפי תאריך תחילת החודש הנוכחי
    const monthStart = new Date(business.current_month_start_date);
    const historyFromStart = (business.recipients_history || []).filter(r => {
        if (!r.sent_date) return false;
        return new Date(r.sent_date) >= monthStart;
    });
    const monthsEarned = Math.floor(historyFromStart.length / 7);
    return addDays(monthStart, (monthsEarned * 30) + 1);
}

/**
 * מחזיר ימים שנותרו עד סיום המנוי. מספר שלילי = פג תוקפו.
 */
export function getBusinessDaysRemaining(business) {
    const monthEnd = getBusinessMonthEnd(business);
    if (!monthEnd) return null;
    return differenceInDays(monthEnd, new Date());
}

/**
 * מחזיר את כתובת המייל הנכונה של בעל העסק לצורך התראות וסליחת מיילים אוטומטיים.
 * עדיפות ל-owner_email (הוזן ידנית ע"י המנהל בעת יצירת העסק), עם נפילה ל-created_by (יוצר העסק במערכת).
 */
export function getBusinessOwnerEmail(business) {
    if (!business) return null;
    return business.owner_email || business.created_by || null;
}

/**
 * האם המנוי עדיין פעיל (לסינון בעמוד הבית).
 */
export function isBusinessSubscriptionActive(business) {
    if (!business?.is_active) return false;
    // עסק חדש בלי תאריך תחילה אבל ששלח מיילים בעבר - נחשב פעיל (תאימות לאחור)
    if (!business.current_month_start_date && !(business.payment_plan === 'premium' && business.payment_status === 'paid')) {
        return (business.total_recipients_sent || 0) > 0;
    }
    const days = getBusinessDaysRemaining(business);
    return days !== null && days > 0;
}