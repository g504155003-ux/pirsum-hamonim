import React from 'react';
import { Switch } from '@/components/ui/switch';
import { NOTIF_COLUMNS, MASTER_KEY } from './notificationMatrixConfig';

export default function NotificationMatrixRow({ business, onToggle, savingCells }) {
  const masterOn = business[MASTER_KEY] !== false;

  return (
    <tr className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
      <td className="py-3 px-4">
        <div className="font-bold text-slate-900">{business.name}</div>
        <div className="text-xs text-slate-500">{business.owner_email}</div>
      </td>
      {NOTIF_COLUMNS.map((col) => {
        const isMaster = col.key === MASTER_KEY;
        const checked = business[col.key] ?? col.default;
        const saving = savingCells.has(`${business.id}:${col.key}`);
        return (
          <td key={col.key} className="py-3 px-4 text-center">
            <Switch
              checked={checked}
              onCheckedChange={(v) => onToggle(business.id, col.key, v)}
              disabled={saving}
              className={(!isMaster && !masterOn) ? 'opacity-40' : ''}
              title={checked ? 'דלוק' : 'כבוי'}
            />
          </td>
        );
      })}
    </tr>
  );
}