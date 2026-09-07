import { Power, MessageSquare, Star, Bell, Megaphone } from 'lucide-react';

// עמודות מטריצת ההתראות — אותן הגדרות וברירות מחדל כמו NotificationPreferencesModal
export const NOTIF_COLUMNS = [
  { key: 'notif_master_enabled', label: 'מתג ראשי', icon: Power, color: 'text-amber-600', default: true },
  { key: 'accept_contact_from_website', label: 'פניות מלקוחות', icon: MessageSquare, color: 'text-blue-600', default: false },
  { key: 'notif_recommendation_pending', label: 'המלצות לאישור', icon: Star, color: 'text-amber-600', default: true },
  { key: 'notif_business_management', label: 'ניהול העסק באתר', icon: Bell, color: 'text-slate-600', default: true },
  { key: 'notif_promotion_reminders', label: 'תזכורות קידום/פרסום', icon: Megaphone, color: 'text-teal-600', default: true },
];

export const MASTER_KEY = 'notif_master_enabled';