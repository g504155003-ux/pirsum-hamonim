/**
 * עזרי סטטוס לשירות הצינתוקים — משותפים למסך הניהול ולתגית המונה בתפריט.
 */

export const hasTzintukPhone = (settings) =>
    !!(settings?.phone && String(settings.phone).trim());

export const isTzintukConnected = (settings) =>
    hasTzintukPhone(settings) &&
    settings.service_enabled === true &&
    settings.phone_verified === true &&
    settings.list_membership_verified === true;