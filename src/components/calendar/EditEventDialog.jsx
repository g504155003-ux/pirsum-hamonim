import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { CalendarClock, AlertCircle } from 'lucide-react';
import { format, addHours } from 'date-fns';
import { friendlyCalendarError } from '@/lib/calendarErrorMessages';

// עריכת אירוע קיים ביומן: כותרת, תאריך ושעות, יום שלם ומיקום.
// אם לאירוע כבר הוגדרה תזכורת צינתוק — היא מתוזמנת מחדש למועד החדש.
export default function EditEventDialog({ open, onClose, event, reminder, onSaved }) {
  const [title, setTitle] = useState('');
  const [allDay, setAllDay] = useState(false);
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !event) return;
    const start = event.start ? new Date(event.start) : new Date();
    const safeStart = isNaN(start.getTime()) ? new Date() : start;
    setTitle(event.title || '');
    setAllDay(!!event.allDay);
    setDate(format(safeStart, 'yyyy-MM-dd'));
    setStartTime(format(safeStart, 'HH:mm'));
    setEndTime(event.end && !event.allDay ? format(new Date(event.end), 'HH:mm') : format(addHours(safeStart, 1), 'HH:mm'));
    setLocation(event.location || '');
    setError('');
  }, [open, event]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) { setError('נא להזין כותרת'); return; }
    if (!allDay && endTime <= startTime) { setError('שעת הסיום חייבת להיות אחרי שעת ההתחלה'); return; }

    setSaving(true);
    try {
      const startISO = allDay ? date : new Date(`${date}T${startTime}`).toISOString();
      const endISO = allDay ? date : new Date(`${date}T${endTime}`).toISOString();
      const res = await base44.functions.invoke('updateGoogleCalendarEvent', {
        event_id: event.id,
        title: title.trim(),
        start: startISO,
        end: endISO,
        allDay,
        location: location.trim(),
      });
      const data = res?.data ?? res;
      if (data?.error) throw new Error(data.error);
      const updated = data.event;

      // תזכורת שתמוזנה לאירוע נדחפת למועד המעודכן — אחרת הצינתוק יגיע בזמן הלא נכון
      let warning = '';
      if (reminder?.minutes_before && !allDay) {
        try {
          const remRes = await base44.functions.invoke('scheduleTzintukReminder', {
            action: 'schedule',
            event: {
              calendar_id: 'primary',
              event_id: updated.id,
              occurrence_id: null,
              event_start: updated.start,
              event_end: updated.end || null,
              all_day: false,
              title: updated.title,
            },
            minutes_before: reminder.minutes_before,
          });
          const remData = remRes?.data ?? remRes;
          if (remData?.error) warning = `האירוע עודכן, אך עדכון התזכורת נכשל: ${remData.error}`;
          else if (remData?.warning) warning = `האירוע עודכן. ${remData.warning}`;
        } catch (remErr) {
          warning = `האירוע עודכן, אך עדכון התזכורת נכשל: ${friendlyCalendarError(remErr, 'נסה שוב מהתפריט של האירוע.')}`;
        }
      }

      onSaved?.(warning);
      onClose();
    } catch (err) {
      setError(friendlyCalendarError(err, 'עדכון האירוע נכשל. נסה שוב בעוד רגע.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-teal-600" />
            עריכת אירוע
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-ev-title">כותרת</Label>
            <Input id="edit-ev-title" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="edit-ev-allDay">כל היום</Label>
            <Switch id="edit-ev-allDay" checked={allDay} onCheckedChange={setAllDay} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-ev-date">תאריך</Label>
            <Input id="edit-ev-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          {!allDay && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="edit-ev-start">התחלה</Label>
                <Input id="edit-ev-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-ev-end">סיום</Label>
                <Input id="edit-ev-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="edit-ev-loc">מיקום (אופציונלי)</Label>
            <Input id="edit-ev-loc" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          {reminder?.minutes_before && (
            <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-2.5 leading-relaxed">
              לאירוע מוגדרת תזכורת צינתוק {reminder.minutes_before} דקות לפני הפגישה — היא תתוזמן מחדש לפי המועד המעודכן.
            </p>
          )}
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span className="flex-1 leading-relaxed">{error}</span>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>ביטול</Button>
            <Button type="submit" className="bg-teal-600 hover:bg-teal-700" disabled={saving}>
              {saving ? 'שומר…' : 'שמור שינויים'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}