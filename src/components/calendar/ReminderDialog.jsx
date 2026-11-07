import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell, BellOff, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import { TZINTUK_NOTICE, REMINDER_STATUS_LABELS, SYNC_STATE_LABELS, YEMOT_SYNC_LABELS } from '@/lib/tzintukLabels';
import { friendlyCalendarError } from '@/lib/calendarErrorMessages';
import { getReminderWindow, useNow, MIN_REMINDER_LEAD } from '@/lib/reminderWindow';
import ReminderTimeHint from '@/components/calendar/ReminderTimeHint';
import ReminderRecipients, { useReminderRecipients } from '@/components/calendar/ReminderRecipients';

export default function ReminderDialog({ open, onClose, event, reminder, defaultMinutes = 30, onSaved }) {
  const [minutes, setMinutes] = useState(String(defaultMinutes));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');

  const recipientState=useReminderRecipients(open && !reminder?.phoneOrigin,reminder?.selected_recipient_ids);
  const now = useNow(open);
  const { eventStart, minutesLeft, options: allowedMinutes } = getReminderWindow(event?.start, now);
  const allowedKey = allowedMinutes.join(',');

  useEffect(() => {
    if (open) {
      setMinutes(String(reminder?.minutes_before ?? defaultMinutes));
      setError('');
      setWarning('');
    }
  }, [open, reminder, defaultMinutes]);

  // זמן התראה שנותן מועד שליחה שכבר עבר אינו מוצע — עוברים לזמן הארוך ביותר שעוד אפשרי
  useEffect(() => {
    if (!open || !allowedMinutes.length) return;
    if (!allowedMinutes.includes(Number(minutes))) {
      setMinutes(String(allowedMinutes[allowedMinutes.length - 1]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, allowedKey, minutes]);

  const handleSave = async () => {
    if(!recipientState.ready) { setError('יש לבחור לפחות מספר טלפון מאומת אחד'); return; }
    if (!allowedMinutes.length) {
      setError(`אין די זמן בין מועד התזכורת למועד הפגישה — הפגישה מתחילה בעוד פחות מ־${MIN_REMINDER_LEAD} דקות. בחר פגישה אחרת או מועד מאוחר יותר.`);
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await base44.functions.invoke('scheduleTzintukReminder', {
        action: 'schedule',
        recipient_ids: recipientState.selected,
        event: {
          calendar_id: 'primary',
          event_id: event.id,
          occurrence_id: null,
          event_start: event.start,
          event_end: event.end || null,
          all_day: !!event.allDay,
          title: event.title,
        },
        minutes_before: allowedMinutes.includes(Number(minutes)) ? Number(minutes) : allowedMinutes[allowedMinutes.length - 1],
      });
      const data = res?.data ?? res;
      if (data?.error) throw new Error(data.error);
      onSaved?.(data?.reminder || null);
      // התזמון בימות המשיח לא אושר — מציגים את הסיבה ולא סוגרים, כדי שלא ייחשב כתקין
      if (data?.warning) {
        setWarning(data.warning);
      } else {
        onClose();
      }
    } catch (err) {
      setError(friendlyCalendarError(err, 'שמירת התזכורת נכשלה. נסה שוב בעוד רגע.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCancelReminder = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await base44.functions.invoke('scheduleTzintukReminder', {
        action: 'cancel',
        event: { event_id: event.id, occurrence_id: null },
      });
      const data = res?.data ?? res;
      if (data?.error) throw new Error(data.error);
      if (data?.warning) {
        setWarning(data.warning);
      } else {
        onSaved?.(null);
        onClose();
      }
    } catch (err) {
      setError(friendlyCalendarError(err, 'ביטול התזכורת נכשל. נסה שוב בעוד רגע.'));
    } finally {
      setSaving(false);
    }
  };

  if (!event) return null;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-teal-600" />
            תזכורת צינתוק לפגישה
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {!reminder?.phoneOrigin && <ReminderRecipients state={recipientState} disabled={saving} />}
          {reminder?.phoneOrigin && <div className="space-y-2 text-sm rounded-lg border p-3">
            <p className="font-semibold">צינתוקים שנקבעו בטלפון</p>
            <p>התזמונים הקיימים מוצגים כאן. ביטול יבטל את הצינתוקים לאירוע זה לכל הנמענים, בלי למחוק את האירוע מהיומן.</p>
            {reminder.deliveries.map(r=><div key={r.id} className="border-t pt-2">
              <span>מספר מסתיים ב־{r.recipient_phone?.slice(-4) || 'ראשי'} · </span>
              <span>{r.send_at ? format(new Date(r.send_at),'d/MM HH:mm') : ''}</span>
              <div>{r.status==='cancelled' && r.yemot_sync_status==='unknown' ? 'הביטול אצל הספק טרם אומת' :
                REMINDER_STATUS_LABELS[r.status] || r.status}
                {r.yemot_sync_status && ' · '+(YEMOT_SYNC_LABELS[r.yemot_sync_status] || r.yemot_sync_status)}</div>
            </div>)}
          </div>}
          <div className="rounded-lg bg-slate-50 border border-slate-100 p-3">
            <div className="font-semibold text-slate-900 text-sm">{event.title}</div>
            <div className="text-xs text-slate-500 mt-0.5">
              {event.start ? format(new Date(event.start), 'EEEE d בMMMM בשעה HH:mm', { locale: he }) : ''}
            </div>
          </div>

          {reminder && (
            <div className="rounded-lg border border-teal-100 bg-teal-50/60 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-900">{REMINDER_STATUS_LABELS[reminder.status] || reminder.status}</span>
                {reminder.status === 'pending' && (
                  <span className="text-slate-600 text-xs">
                    שליחה מתוכננת: {format(new Date(reminder.send_at), 'd/MM HH:mm', { locale: he })}
                  </span>
                )}
              </div>
              {reminder.last_sync_state && reminder.last_sync_state !== 'ok' && (
                <div className="text-xs text-amber-700 mt-1">{SYNC_STATE_LABELS[reminder.last_sync_state]}</div>
              )}
              {reminder.yemot_sync_status && (
                <div className={`text-xs mt-1 ${reminder.yemot_sync_status === 'ok' ? 'text-emerald-700' : reminder.yemot_sync_status === 'error' ? 'text-red-600' : 'text-amber-700'}`}>
                  {YEMOT_SYNC_LABELS[reminder.yemot_sync_status] || reminder.yemot_sync_status}
                </div>
              )}
            </div>
          )}

          {!reminder?.phoneOrigin && <div className="space-y-2">
            <Label>זמן ההתראה לפני הפגישה</Label>
            <ReminderTimeHint now={now} eventStart={eventStart} minutesLeft={minutesLeft} />
            {allowedMinutes.length ? (
              <Select value={minutes} onValueChange={setMinutes}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {allowedMinutes.map((m) => (
                    <SelectItem key={m} value={String(m)}>{m} דקות</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5 leading-relaxed">
                אין די זמן לקביעת תזכורת לפני הפגישה הזו — הזמן הקצר ביותר הוא {MIN_REMINDER_LEAD} דקות לפניה.
              </p>
            )}
          </div>}

          <p className="text-xs text-slate-500 leading-relaxed">{TZINTUK_NOTICE}</p>
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span className="flex-1 leading-relaxed">{error}</span>
            </div>
          )}
          {warning && (
            <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">{warning}</p>
          )}

          <DialogFooter className="flex flex-col sm:flex-row gap-2">
            {reminder && (
              <Button
                type="button"
                variant="outline"
                className="text-red-600 hover:bg-red-50 border-red-200 sm:mr-auto"
                onClick={handleCancelReminder}
                disabled={saving}
              >
                <BellOff className="w-4 h-4 ml-2" />
                {reminder?.phoneOrigin ? 'ביטול כל הצינתוקים לאירוע' : 'ביטול התזכורת'}
              </Button>
            )}
            {!reminder?.phoneOrigin && <Button type="button" className="bg-teal-600 hover:bg-teal-700" onClick={handleSave} disabled={saving}>
              <Bell className="w-4 h-4 ml-2" />
              {saving ? 'שומר…' : reminder ? 'עדכון תזכורת' : 'הפעלת תזכורת'}
            </Button>}
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}