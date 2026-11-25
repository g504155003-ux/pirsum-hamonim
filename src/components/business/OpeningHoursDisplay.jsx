import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';
import { DAYS, getOpenStatus, formatRanges, hasOpeningHours } from '@/lib/openingHoursUtils';

// תצוגת שעות פתיחה ושירות בדף העסק — כולל סטטוס "פתוח כעת / סגור כעת" בזמן אמת
export default function OpeningHoursDisplay({ openingHours }) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  if (!hasOpeningHours({ opening_hours: openingHours })) return null;
  const status = getOpenStatus(openingHours, now);

  return (
    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-slate-900 font-bold">
          <Clock className="w-4 h-4 text-teal-600" />
          <span>שעות פתיחה ושירות</span>
        </div>
        <span className={`shrink-0 whitespace-nowrap text-sm font-bold px-3 py-1 rounded-full ${status === 'open' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
          {status === 'open' ? '🟢 פתוח כעת' : '🔴 סגור כעת'}
        </span>
      </div>
      <div className="space-y-1.5 text-sm">
        {DAYS.map((day) => {
          const ranges = openingHours?.[day.key] || [];
          return (
            <div key={day.key} className="flex justify-between items-center text-slate-600">
              <span>{day.label}</span>
              <span className="font-medium [direction:ltr] text-left">{formatRanges(ranges)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}