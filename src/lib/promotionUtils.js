/**
 * חישוב נקודות קידום פעילות ותאריך סיום תקופת הפרסום.
 * כל נקודת קידום תקפה 30 ימים ממועד הפעולה.
 */

import { addDays, differenceInDays } from 'date-fns';

const PROMOTION_POINT_VALIDITY_DAYS = 30;

/**
 * מחזיר את כל נקודות הקידום שעדיין בתוקף (30 ימים אחרונים).
 */
export function getActivePromotionPoints(business) {
    if (!business?.promotion_points || !Array.isArray(business.promotion_points)) return [];
    const now = Date.now();
    const cutoff = now - PROMOTION_POINT_VALIDITY_DAYS * 24 * 60 * 60 * 1000;
    return business.promotion_points
        .map(ts => {
            const d = new Date(ts);
            return isNaN(d.getTime()) ? null : d;
        })
        .filter(d => d && d.getTime() >= cutoff);
}

/**
 * מספר נקודות הקידום הפעילות (לדירוג).
 */
export function getActivePromotionPointsCount(business) {
    return getActivePromotionPoints(business).length;
}

/**
 * תאריך הפקיעה הקרוב ביותר של נקודת קידום (הנקודה שתפוג ראשונה).
 * מחזיר null אם אין נקודות פעילות.
 */
export function getNextPromotionPointExpiry(business) {
    const active = getActivePromotionPoints(business);
    if (active.length === 0) return null;
    const sorted = active.sort((a, b) => a.getTime() - b.getTime());
    const earliest = sorted[0];
    return new Date(earliest.getTime() + PROMOTION_POINT_VALIDITY_DAYS * 24 * 60 * 60 * 1000);
}

/**
 * תאריך הפקיעה הרחוק ביותר של נקודת קידום (מתי ייגמרו כל הנקודות).
 */
export function getLastPromotionPointExpiry(business) {
    const active = getActivePromotionPoints(business);
    if (active.length === 0) return null;
    const sorted = active.sort((a, b) => b.getTime() - a.getTime());
    const latest = sorted[0];
    return new Date(latest.getTime() + PROMOTION_POINT_VALIDITY_DAYS * 24 * 60 * 60 * 1000);
}

/**
 * תאריך סיום תקופת הפרסום.
 * משתמש ב-publishing_end_date (השדה החדש).
 * אם לא קיים — נופל לחישוב מורשת (payment_date + payment_months, או current_month_start_date).
 */
export function getPublishingEndDate(business) {
    if (!business) return null;

    // השדה החדש — מקור האמת
    if (business.publishing_end_date) {
        const d = new Date(business.publishing_end_date);
        if (!isNaN(d.getTime())) return d;
    }

    // מורשת: עסק פרמיום ששילם
    if (business.payment_plan === 'premium' && business.payment_status === 'paid' && business.payment_date && business.payment_months) {
        const d = new Date(business.payment_date);
        d.setMonth(d.getMonth() + parseInt(business.payment_months));
        return d;
    }

    // מורשת: עסק קהילתי
    if (business.current_month_start_date) {
        const monthStart = new Date(business.current_month_start_date);
        const historyFromStart = (business.recipients_history || []).filter(r => {
            if (!r?.sent_date) return false;
            return new Date(r.sent_date) >= monthStart;
        });
        const monthsEarned = Math.floor(historyFromStart.length / 7);
        return addDays(monthStart, monthsEarned * 30 + 1);
    }

    return null;
}

/**
 * האם תקופת הפרסום פעילה (תאריך הסיום טרם חלף והעסק מאושר).
 */
export function isPublishingActive(business) {
    if (!business?.is_active) return false;
    const endDate = getPublishingEndDate(business);
    if (!endDate) return false;
    // השוואה ברמת ימים (לא מילישניות) — עקבי עם עמוד הניהול.
    // כאשר daysRemaining <= 0 העסק פג תוקפו ויש להסתירו מהאתר.
    return differenceInDays(endDate, new Date()) > 0;
}

/**
 * ימים שנותרו עד סיום תקופת הפרסום. מספר שלילי = פג תוקפו.
 */
export function getPublishingDaysRemaining(business) {
    const endDate = getPublishingEndDate(business);
    if (!endDate) return null;
    // שימוש ב-differenceInDays (מקצץ) — עקבי עם חישוב הכרטיס בעמוד הניהול
    return differenceInDays(endDate, new Date());
}

/**
 * האם העסק זכאי לקידום דירוג מנקודות קידום.
 * הקידום תקף רק כל עוד העסק בתקופת פרסום פעילה.
 */
export function isEligibleForPromotionBoost(business) {
    return isPublishingActive(business);
}

/**
 * מיון עסקים — עסקים ללא תמונות (image_urls) מוצבים בתחתית הרשימה.
 * שומר על הסדר המקורי בתוך כל קבוצה (עם תמונות / בלי תמונות).
 * קידום ידני (admin_boost_rank) אינו מושפע — יש להפריד עסקים מקודמים ידנית לפני הקריאה.
 * @param {Array} businesses - מערך עסקים
 * @returns {Array} מערך ממוין — עסקים עם תמונות ראשונים, ללא תמונות בסוף
 */
export function sortBusinessesImagesFirst(businesses) {
    if (!Array.isArray(businesses)) return [];
    const hasImages = [];
    const noImages = [];
    for (const b of businesses) {
        if (b && Array.isArray(b.image_urls) && b.image_urls.length > 0) {
            hasImages.push(b);
        } else {
            noImages.push(b);
        }
    }
    return [...hasImages, ...noImages];
}