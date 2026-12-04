import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/page-dialog';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Mail, MessageSquare, Star, Bell, Megaphone, BellOff, Loader2 } from 'lucide-react';

export const TOGGLES = [
  {
    key: 'accept_contact_from_website',
    icon: MessageSquare,
    color: 'blue',
    title: 'פניות מלקוחות',
    desc: 'מיילים מלקוחות מתעניינים שמגיעים דרך כפתור "שלח הודעה" בדף העסק'
  },
  {
    key: 'notif_recommendation_pending',
    icon: Star,
    color: 'amber',
    title: 'המלצות הממתינות לאישור',
    desc: 'מיילים מהמערכת על המלצה חדשה שממתינה לאישור בעל העסק'
  },
  {
    key: 'notif_business_management',
    icon: Bell,
    color: 'slate',
    title: 'ניהול העסק באתר',
    desc: 'מיילים מהמערכת על ניהול העסק — אזהרות תפוגת פרסום והתראות מערכת'
  },
  {
    key: 'notif_promotion_reminders',
    icon: Megaphone,
    color: 'teal',
    title: 'תזכורות קידום/פרסום',
    desc: 'מיילי דחיפה לקדם את העסק, תזכורות שיווק ופרסום'
  }
];

export const colorMap = {
  blue: { bg: 'bg-blue-50', border: 'border-blue-200', icon: 'bg-blue-100 text-blue-600' },
  amber: { bg: 'bg-amber-50', border: 'border-amber-200', icon: 'bg-amber-100 text-amber-600' },
  slate: { bg: 'bg-slate-50', border: 'border-slate-200', icon: 'bg-slate-100 text-slate-600' },
  teal: { bg: 'bg-teal-50', border: 'border-teal-200', icon: 'bg-teal-100 text-teal-600' }
};

export default function NotificationPreferencesModal({ open, onClose, business }) {
  const [prefs, setPrefs] = useState({});
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open || !business) return;
    setTouched(false);
    setPrefs({
      accept_contact_from_website: business.accept_contact_from_website ?? false,
      notif_master_enabled: business.notif_master_enabled ?? true,
      notif_recommendation_pending: business.notif_recommendation_pending ?? true,
      notif_business_management: business.notif_business_management ?? true,
      notif_promotion_reminders: business.notif_promotion_reminders ?? true
    });
  }, [open, business]);

  const masterEnabled = prefs.notif_master_enabled !== false;

  const handleChange = (key, value) => {
    setTouched(true);
    setPrefs(prev => ({ ...prev, [key]: value }));
  };

  const handleMaster = (value) => {
    setTouched(true);
    setPrefs(prev => ({ ...prev, notif_master_enabled: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await base44.entities.Business.update(business.id, {
        accept_contact_from_website: prefs.accept_contact_from_website,
        notif_master_enabled: prefs.notif_master_enabled,
        notif_recommendation_pending: prefs.notif_recommendation_pending,
        notif_business_management: prefs.notif_business_management,
        notif_promotion_reminders: prefs.notif_promotion_reminders
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <Bell className="w-5 h-5 text-teal-600" />
            התראות מערכת — {business?.name}
          </DialogTitle>
          <DialogDescription>
            בחר אילו מיילים תרצה לקבל מהאתר. ניתן לכבות את הכל במתג הראשי למטה.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {TOGGLES.map(({ key, icon: Icon, color, title, desc }) => {
            const c = colorMap[color];
            const enabled = masterEnabled && prefs[key];
            return (
              <div key={key} className={`rounded-xl border p-4 flex items-start justify-between gap-3 transition-opacity ${c.bg} ${c.border} ${!masterEnabled ? 'opacity-50' : ''}`}>
                <div className="flex items-start gap-3 flex-1">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${c.icon}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-slate-800 text-sm">{title}</div>
                    <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">{desc}</div>
                  </div>
                </div>
                <Switch
                  checked={enabled}
                  disabled={!masterEnabled}
                  onCheckedChange={(v) => handleChange(key, v)}
                />
              </div>
            );
          })}
        </div>

        {/* מתג ראשי */}
        <div className={`rounded-xl border-2 p-4 flex items-center justify-between gap-3 transition-colors ${masterEnabled ? 'bg-teal-50 border-teal-300' : 'bg-red-50 border-red-300'}`}>
          <div className="flex items-center gap-3">
            {masterEnabled ? (
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-teal-100 text-teal-600">
                <Mail className="w-5 h-5" />
              </div>
            ) : (
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-red-100 text-red-600">
                <BellOff className="w-5 h-5" />
              </div>
            )}
            <div>
              <div className="font-bold text-slate-800 text-sm">
                {masterEnabled ? 'קבלת כל המיילים פעילה' : 'כל המיילים כבויים'}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {masterEnabled ? 'כיבוי יחסום את כל סוגי המיילים מהאתר' : 'הדלקה תאפשר את כל סוגי המיילים שנבחרו למעלה'}
              </div>
            </div>
          </div>
          <Switch
            checked={masterEnabled}
            onCheckedChange={handleMaster}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>ביטול</Button>
          <Button onClick={handleSave} disabled={saving || !touched} className="bg-teal-600 hover:bg-teal-700">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            שמור הגדרות
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}