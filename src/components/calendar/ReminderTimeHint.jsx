import React from 'react';
import { format } from 'date-fns';
import { Clock } from 'lucide-react';

export default function ReminderTimeHint({ now, eventStart, minutesLeft }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2 text-xs text-slate-600">
      <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
        <Clock className="w-3.5 h-3.5" />
        השעה כעת {format(new Date(now), 'HH:mm:ss')}
      </span>
      {eventStart && <span>הפגישה ב־{format(new Date(eventStart), 'HH:mm')}</span>}
      {Number.isFinite(minutesLeft) && <span>נותרו {minutesLeft} דק׳</span>}
    </div>
  );
}