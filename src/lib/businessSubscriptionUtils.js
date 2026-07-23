import { getPublishingEndDate, getPublishingDaysRemaining, isPublishingActive } from './promotionUtils';

// Re-export עם שמות תואמים לשימוש הקיים
export const getBusinessMonthEnd = getPublishingEndDate;
export const getBusinessDaysRemaining = getPublishingDaysRemaining;

/**
 * האם המנוי עדיין פעיל (לסינון בעמוד הבית).
 * משתמש ב-publishing_end_date כמקור האמת, עם נפילה ללוגיקה מורשת.
 */
export function isBusinessSubscriptionActive(business) {
    return isPublishingActive(business);
}

/**
 * מחזיר את כתובת המייל הנכונה של בעל העסק.
 */
export function getBusinessOwnerEmail(business) {
    if (!business) return null;
    return business.owner_email || business.created_by || null;
}

// Re-export פונקציות חדשות
export { getPublishingEndDate, getPublishingDaysRemaining, isPublishingActive } from './promotionUtils';