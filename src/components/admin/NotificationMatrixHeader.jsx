import React from 'react';
import { NOTIF_COLUMNS } from './notificationMatrixConfig';

export default function NotificationMatrixHeader() {
  return (
    <thead className="bg-slate-50 border-b border-slate-200">
      <tr>
        <th className="py-3 px-4 text-right text-slate-900 font-bold whitespace-nowrap min-w-[180px]">
          שם עסק
        </th>
        {NOTIF_COLUMNS.map((col) => (
          <th key={col.key} className="py-3 px-4 text-center whitespace-nowrap min-w-[110px]">
            <div className="flex flex-col items-center gap-1">
              {React.createElement(col.icon, { className: `w-4 h-4 ${col.color}` })}
              <span className="text-xs font-bold text-slate-700">{col.label}</span>
            </div>
          </th>
        ))}
      </tr>
    </thead>
  );
}