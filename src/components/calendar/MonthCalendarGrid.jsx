import React from 'react';
import { format, startOfMonth, startOfWeek, addDays, isSameMonth, isSameDay, isToday } from 'date-fns';
import { he } from 'date-fns/locale';
import { ChevronRight, ChevronLeft } from 'lucide-react';

const WEEKDAYS = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

const ymd = (d) => format(d, 'yyyy-MM-dd');

export default function MonthCalendarGrid({ monthDate, events, selectedDate, onPrev, onNext, onSelectDay }) {
  const monthStart = startOfMonth(monthDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));

  const eventsByDay = {};
  (events || []).forEach((ev) => {
    if (!ev.start) return;
    const d = new Date(ev.start);
    if (isNaN(d.getTime())) return;
    const key = ymd(d);
    (eventsByDay[key] = eventsByDay[key] || []).push(ev);
  });

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <button type="button" onClick={onPrev} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600">
          <ChevronRight className="w-5 h-5" />
        </button>
        <h2 className="text-lg md:text-xl font-bold text-slate-900">
          {format(monthDate, 'MMMM yyyy', { locale: he })}
        </h2>
        <button type="button" onClick={onNext} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600">
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/60">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-center text-xs font-bold text-slate-400 py-2">{w}</div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {days.map((day) => {
          const key = ymd(day);
          const dayEvents = eventsByDay[key] || [];
          const inMonth = isSameMonth(day, monthDate);
          const isSel = selectedDate && isSameDay(day, selectedDate);
          const today = isToday(day);
          return (
            <button
              type="button"
              key={key}
              onClick={() => onSelectDay(day)}
              className={`min-h-[72px] md:min-h-[96px] border-b border-l border-slate-100 p-1.5 text-right align-top flex flex-col gap-1 transition-colors ${
                isSel ? 'bg-teal-50 ring-1 ring-teal-300' : 'hover:bg-slate-50'
              } ${!inMonth ? 'bg-slate-50/40 opacity-50' : ''}`}
            >
              <span className={`text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full ${
                today ? 'bg-teal-600 text-white' : 'text-slate-700'
              }`}>{format(day, 'd')}</span>
              <div className="flex flex-col gap-0.5 overflow-hidden">
                {dayEvents.slice(0, 3).map((ev) => (
                  <span key={ev.id} className="text-[10px] md:text-xs truncate px-1.5 py-0.5 rounded bg-teal-100 text-teal-800" title={ev.title}>
                    {ev.allDay ? '' : (ev.start && format(new Date(ev.start), 'HH:mm') + ' ')}
                    {ev.title}
                  </span>
                ))}
                {dayEvents.length > 3 && (
                  <span className="text-[10px] text-slate-400 px-1">+{dayEvents.length - 3} עוד</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}