import { base44 } from '@/api/base44Client';

// כתובות ברירת מחדל אם ה-entity ריק - שמירה על תאימות לאחור
const FALLBACK_ADMIN_EMAILS = ['g504155003@gmail.com', 'chevipirsum@gmail.com'];

/**
 * מחזיר את רשימת כל כתובות המייל הפעילות שצריכות לקבל התראות מנהל.
 * אם ה-entity ריק או נכשל - מחזיר את כתובות ברירת המחדל.
 */
export async function getAdminNotificationEmails() {
    try {
        const recipients = await base44.entities.AdminNotificationRecipient.list();
        const active = (recipients || [])
            .filter(r => r.is_active !== false && r.email)
            .map(r => r.email.trim())
            .filter(Boolean);
        
        if (active.length === 0) return FALLBACK_ADMIN_EMAILS;
        return active;
    } catch (err) {
        console.error('Failed to load admin recipients, using fallback:', err);
        return FALLBACK_ADMIN_EMAILS;
    }
}