import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Users, Eye, Bot, Percent } from 'lucide-react';

const CARDS = [
  { key: 'humanVisitors', label: 'מבקרים אמיתיים', icon: Users, color: 'bg-teal-500' },
  { key: 'humanViews', label: 'צפיות אמיתיות בעמודים', icon: Eye, color: 'bg-blue-500' },
  { key: 'botHits', label: 'פגיעות בוטים (לא נספרות)', icon: Bot, color: 'bg-slate-400' },
  { key: 'botShare', label: 'אחוז בוטים מהתנועה', icon: Percent, color: 'bg-rose-500', suffix: '%' },
];

export default function TrafficKpis({ totals }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {CARDS.map(({ key, label, icon: Icon, color, suffix }) => (
        <Card key={key} className="border-0 shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-xl ${color}`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-slate-500">{label}</p>
                <p className="text-2xl font-black text-slate-900">
                  {Number(totals?.[key] || 0).toLocaleString('he-IL')}{suffix || ''}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}