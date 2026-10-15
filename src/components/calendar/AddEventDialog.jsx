import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { format } from 'date-fns';

export default function AddEventDialog({ open, onClose, selectedDate, onCreated }) {
  const [title, setTitle] = useState('');
  const [allDay, setAllDay] = useState(false);
  const [date, setDate] = useState(format(selectedDate, 'yyyy-MM-dd'));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setDate(format(selectedDate, 'yyyy-MM-dd'));
      setTitle('');
      setLocation('');
      setError('');
      setAllDay(false);
    }
  }, [open, selectedDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) { setError('נא להזין כותרת'); return; }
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
      });
      const data = res?.data ?? res;
      if (data?.error) throw new Error(data.error);
      onCreated?.();
      onClose();
    } catch (err) {
      setError(err?.message || 'יצירת האירוע נכשלה');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md" dir="rtl">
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
                <Input id="ev-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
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
          {error && <p className="text-sm text-red-600">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>ביטול</Button>
            <Button type="submit" className="bg-teal-600 hover:bg-teal-700" disabled={saving}>
              {saving ? 'שומר…' : 'הוסף אירוע'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}