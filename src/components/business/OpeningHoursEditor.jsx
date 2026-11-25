import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, Trash2 } from 'lucide-react';
import { DAYS } from '@/lib/openingHoursUtils';

// עורך שעות פתיחה ושירות — עד שני טווחי שעות לכל יום, עם אפשרות סימון יום כסגור
export default function OpeningHoursEditor({ value, onChange }) {
  const hours = value || {};
  const updateDay = (dayKey, ranges) => onChange({ ...hours, [dayKey]: ranges });
  const setRange = (dayKey, idx, field, val) => {
    const ranges = [...(hours[dayKey] || [])];
    ranges[idx] = { ...ranges[idx], [field]: val };
    updateDay(dayKey, ranges);
  };
  const addRange = (dayKey) => {
    const ranges = [...(hours[dayKey] || [])];
    if (ranges.length >= 2) return;
    ranges.push({ open: '16:00', close: '20:00' });
    updateDay(dayKey, ranges);
  };
  const removeRange = (dayKey, idx) => updateDay(dayKey, (hours[dayKey] || []).filter((_, i) => i !== idx));
  const toggleClosed = (dayKey, close) => updateDay(dayKey, close ? [] : [{ open: '08:00', close: '17:00' }]);

  return (
    <div className="space-y-2">
      {DAYS.map((day) => {
        const ranges = hours[day.key] || [];
        const isClosed = ranges.length === 0;
        return (
          <div key={day.key} className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 bg-slate-50 rounded-lg border border-slate-100">
            <div className="flex items-center justify-between sm:justify-start gap-2 sm:w-32 flex-shrink-0">
              <span className="text-sm font-bold text-slate-800">יום {day.label}</span>
              <button
                type="button"
                onClick={() => toggleClosed(day.key, !isClosed)}
                className={`text-xs font-bold px-2.5 py-1 rounded-full transition-colors ${isClosed ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'}`}
              >
                {isClosed ? 'סגור' : 'פתוח'}
              </button>
            </div>
            <div className="flex-1 space-y-2">
              {!isClosed && ranges.map((r, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input type="time" value={r.open} onChange={(e) => setRange(day.key, idx, 'open', e.target.value)} className="w-32 min-w-0 flex-1 bg-white px-2 text-sm [direction:ltr] sm:flex-none sm:px-3" />
                  <span className="text-slate-400 text-sm">עד</span>
                  <Input type="time" value={r.close} onChange={(e) => setRange(day.key, idx, 'close', e.target.value)} className="w-32 min-w-0 flex-1 bg-white px-2 text-sm [direction:ltr] sm:flex-none sm:px-3" />
                  {ranges.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-red-500" onClick={() => removeRange(day.key, idx)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              ))}
              {!isClosed && ranges.length < 2 && (
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={() => addRange(day.key)}>
                  <Plus className="w-3 h-3 ml-1" /> הוסף טווח נוסף
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}