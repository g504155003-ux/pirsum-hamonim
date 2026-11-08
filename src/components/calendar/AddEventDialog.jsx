import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell, Mail, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { TZINTUK_NOTICE } from '@/lib/tzintukLabels';
import { friendlyCalendarError } from '@/lib/calendarErrorMessages';
import { getReminderWindow, useNow, MIN_REMINDER_LEAD } from '@/lib/reminderWindow';
import ReminderTimeHint from '@/components/calendar/ReminderTimeHint';
import TzintukSettings from '@/pages/TzintukSettings';
import ReminderRecipients, { useReminderRecipients } from '@/components/calendar/ReminderRecipients';

// שעת סיום שאינה אחרי שעת ההתחלה — מזיזה את הסיום לשעה אחרי ההתחלה
const toMinutes = (t) => {
  const [h, m] = String(t).split(':').map(Number);
  return h * 60 + m;
};
const toTimeString = (total) =>
  `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
const endAfterStart = (start, currentEnd) => {
  if (!start || !currentEnd) return currentEnd;
  if (toMinutes(currentEnd) > toMinutes(start)) return currentEnd;
  return toTimeString(Math.min(toMinutes(start) + 60, 23 * 60 + 59));
};

export default function AddEventDialog({ open, onClose, selectedDate, onCreated }) {
  const [title, setTitle] = useState('');
  const [allDay, setAllDay] = useState(false);
  const [date, setDate] = useState(format(selectedDate, 'yyyy-MM-dd'));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [remMinutes, setRemMinutes] = useState('30');
  const [googleEmailEnabled,setGoogleEmailEnabled]=useState(false);
  const [googleEmailMinutes,setGoogleEmailMinutes]=useState('30');
  const [savedEvent, setSavedEvent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showPhoneSetup,setShowPhoneSetup]=useState(false);

  const recipientState=useReminderRecipients(open && reminderEnabled && !allDay && !showPhoneSetup);
  const now = useNow(open);
  const eventStartValue = !allDay && date && startTime ? new Date(`${date}T${startTime}`) : null;
  const { eventStart, minutesLeft, options: allowedMinutes } = getReminderWindow(eventStartValue, now);
  const allowedKey = allowedMinutes.join(',');

  // בחירת זמן התראה שאינו אפשרי עוד (הפגישה קרובה מהזמן שנבחר) מוחלפת בזמן הארוך ביותר שעוד אפשרי
  useEffect(() => {
    if (!reminderEnabled || !allowedMinutes.length) return;
    if (!allowedMinutes.includes(Number(remMinutes))) {
      setRemMinutes(String(allowedMinutes[allowedMinutes.length - 1]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reminderEnabled, allowedKey, remMinutes]);

  useEffect(() => {
    if (open) {
      setDate(format(selectedDate, 'yyyy-MM-dd'));
      setTitle('');
      setLocation('');
      setError('');
      setAllDay(false);
      setReminderEnabled(false);
      setRemMinutes('30');setGoogleEmailEnabled(false);setGoogleEmailMinutes('30');
      setSavedEvent(null);setShowPhoneSetup(false);
    }
  }, [open, selectedDate]);

  const scheduleReminder = async (created) => {
    const res = await base44.functions.invoke('scheduleTzintukReminder', {
      action: 'schedule',
      recipient_ids: recipientState.selected,
      event: {
        calendar_id: 'primary',
        event_id: created.id,
        occurrence_id: null,
        event_start: created.start,
        event_end: created.end || null,
        all_day: !!created.allDay,
        title: created.title,
      },
      minutes_before: allowedMinutes.includes(Number(remMinutes)) ? Number(remMinutes) : allowedMinutes[allowedMinutes.length - 1],
    });
    const data = res?.data ?? res;
    if (data?.error) throw new Error(data.error);
    if (data?.warning) throw new Error(data.warning);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (reminderEnabled && !allDay && !recipientState.ready) { setError('יש לבחור לפחות מספר טלפון מאומת אחד לפני שמירת האירוע.'); return; }
    if (!title.trim()) { setError('נא להזין כותרת'); return; }
    if (reminderEnabled && !allDay && !allowedMinutes.length) {
      setError(`אין די זמן בין מועד התזכורת למועד הפגישה — הפגישה מתחילה בעוד פחות מ־${MIN_REMINDER_LEAD} דקות. בחר מועד התחלה מאוחר יותר או בטל את התזכורת.`);
      return;
    }
    if(googleEmailEnabled && !allDay && (!eventStartValue || eventStartValue.getTime()-Number(googleEmailMinutes)*60000<=Date.now())) {
      setError('מועד תזכורת המייל כבר עבר. בחר זמן התראה קצר יותר או מועד אירוע מאוחר יותר.');return;
    }
    setSaving(true);
    try {
      const startISO = allDay ? date : new Date(`${date}T${startTime}`).toISOString();
      const endISO = allDay ? date : new Date(`${date}T${endTime}`).toISOString();
      const res = await base44.functions.invoke('createGoogleCalendarEvent', {
        title: title.trim(),
        start: startISO,
        end: endISO,
        allDay,
        location: location.trim() || undefined,
        google_email_minutes:googleEmailEnabled && !allDay ? Number(googleEmailMinutes) : null,
      });
      const data = res?.data ?? res;
      if (data?.error) throw new Error(data.error);
      const created = data.event;
      if (reminderEnabled && !allDay) {
        try {
          await scheduleReminder(created);
        } catch (remErr) {
          // האירוע נוצר ב-Google אך שמירת התזכורת נכשלה — מציגים במפורש וניתן לנסות שוב בלי ליצור אירוע כפול
          setSavedEvent(created);
          setError('האירוע נוצר ב-Google, אך שמירת התזכורת נכשלה. ' + friendlyCalendarError(remErr, 'אפשר לנסות שוב לשמור את התזכורת.'));
          setSaving(false);
          return;
        }
      }
      onCreated?.();
      onClose();
    } catch (err) {
      setError(friendlyCalendarError(err, 'יצירת האירוע נכשלה. נסה שוב בעוד רגע.'));
    } finally {
      setSaving(false);
    }
  };

  const retryReminder = async () => {
    if (!savedEvent) return;
    setSaving(true);
    setError('');
    try {
      if(!recipientState.ready) throw new Error('יש לבחור מספר טלפון מאומת');
      await scheduleReminder(savedEvent);
      onCreated?.();
      onClose();
    } catch (err) {
      setError('שמירת התזכורת נכשלה שוב. ' + friendlyCalendarError(err, 'נסה שוב בעוד רגע.'));
    } finally {
      setSaving(false);
    }
  };

  if(showPhoneSetup) return <Dialog open={open} onOpenChange={o=>{if(!o)setShowPhoneSetup(false);}}>
    <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
      <DialogHeader><DialogTitle>הגדרת מספר טלפון לצינתוק</DialogTitle></DialogHeader>
      <TzintukSettings embedded onBack={()=>setShowPhoneSetup(false)} onComplete={()=>{setShowPhoneSetup(false);recipientState.retry();}} />
    </DialogContent>
  </Dialog>;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>הוספת אירוע ליומן</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ev-title">כותרת</Label>
            <Input id="ev-title" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="ev-allDay">כל היום</Label>
            <Switch id="ev-allDay" checked={allDay} onCheckedChange={setAllDay} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ev-date">תאריך</Label>
            <Input id="ev-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          {!allDay && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="ev-start">התחלה</Label>
                <Input
                  id="ev-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => {
                    const value = e.target.value;
                    setStartTime(value);
                    setEndTime((prev) => endAfterStart(value, prev));
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ev-end">סיום</Label>
                <Input id="ev-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="ev-loc">מיקום (אופציונלי)</Label>
            <Input id="ev-loc" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          {!allDay && (
            <ReminderTimeHint now={now} eventStart={eventStart} minutesLeft={minutesLeft} />
          )}
          {!allDay && (
            <div className="flex items-center justify-between rounded-lg border-2 border-teal-300 bg-teal-50/50 p-3">
              <div>
                <Label className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-teal-600" />
                  תזכורת צינתוק
                </Label>
                <p className="text-xs text-slate-500 mt-1 max-w-[240px]">{TZINTUK_NOTICE}</p>
              </div>
              <Switch checked={reminderEnabled} onCheckedChange={setReminderEnabled} />
            </div>
          )}
          {reminderEnabled && !allDay && (
            <div className="space-y-2 rounded-lg border-2 border-teal-300 bg-teal-50/50 p-3">
              {!recipientState.loading && !recipientState.error && recipientState.options.length===0 ?
                <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-3">
                  <p className="text-sm">כדי לקבל צינתוק על אירוע ביומן, יש להגדיר ולאמת תחילה מספר טלפון.</p>
                  <Button type="button" variant="outline" onClick={()=>setShowPhoneSetup(true)}>מעבר להגדרת מספר טלפון לצינתוק</Button>
                </div> : <ReminderRecipients state={recipientState} disabled={saving} />}
              <Label>זמן ההתראה לפני הפגישה</Label>
              {allowedMinutes.length ? (
                <Select value={remMinutes} onValueChange={setRemMinutes}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {allowedMinutes.map((m) => (
                      <SelectItem key={m} value={String(m)}>{m} דקות</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5 leading-relaxed">
                  אין די זמן לקביעת תזכורת לפני הפגישה הזו — הזמן הקצר ביותר הוא {MIN_REMINDER_LEAD} דקות לפניה. בחר מועד התחלה מאוחר יותר.
                </p>
              )}
            </div>
          )}
          {!allDay && <div className="rounded-lg border-2 border-violet-300 bg-violet-50/50 p-3 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="ev-google-email" className="flex items-center gap-2"><Mail className="w-4 h-4 text-teal-600" />תזכורת מייל דרך גוגל</Label>
              <Switch id="ev-google-email" checked={googleEmailEnabled} onCheckedChange={setGoogleEmailEnabled} disabled={saving || !!savedEvent} />
            </div>
            <p className="text-xs text-slate-500">Google תשלח את התזכורת למייל של חשבון היומן, גם כשהאתר סגור.</p>
            {googleEmailEnabled && <div className="space-y-2">
              <Label>מתי לקבל מייל לפני האירוע?</Label>
              <Select value={googleEmailMinutes} onValueChange={setGoogleEmailMinutes} disabled={saving || !!savedEvent}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{[5,10,15,30,60,120,1440,2880,10080].map(m=><SelectItem key={m} value={String(m)}>{m>=1440 ? (m/1440)+' ימים' : m>=60 ? (m/60)+' שעות' : m+' דקות'}</SelectItem>)}</SelectContent>
              </Select>
            </div>}
          </div>}
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span className="flex-1 leading-relaxed">{error}</span>
            </div>
          )}
          <DialogFooter className={savedEvent ? 'flex gap-2' : ''}>
            {savedEvent && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => { onCreated?.(); onClose(); }}
                >
                  סיום בלי תזכורת
                </Button>
                <Button type="button" className="bg-teal-600 hover:bg-teal-700" onClick={retryReminder} disabled={saving || !recipientState.ready}>
                  {saving ? 'מנסה…' : 'נסה שוב לשמור תזכורת'}
                </Button>
              </>
            )}
            {!savedEvent && (
              <>
                <Button type="button" variant="outline" onClick={onClose} disabled={saving}>ביטול</Button>
                <Button type="submit" className="bg-teal-600 hover:bg-teal-700" disabled={saving || (reminderEnabled && !allDay && !recipientState.ready)}>
                  {saving ? 'שומר…' : 'הוסף אירוע'}
                </Button>
              </>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}