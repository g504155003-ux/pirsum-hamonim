import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Globe, Smartphone } from 'lucide-react';

const COUNTRY_LABELS = {
  IL: 'ישראל', US: 'ארה"ב', CN: 'סין', GB: 'בריטניה', DE: 'גרמניה', FR: 'צרפת',
  CA: 'קנדה', IN: 'הודו', RU: 'רוסיה', BR: 'ברזיל', NL: 'הולנד', SG: 'סינגפור',
  HK: 'הונג קונג', IE: 'אירלנד', AU: 'אוסטרליה', JP: 'יפן', KR: 'קוריאה', TR: 'טורקיה',
  AE: 'איחוד האמירויות', CH: 'שווייץ', SE: 'שוודיה', ES: 'ספרד', IT: 'איטליה',
};

const DEVICE_LABELS = {
  mobile: 'טלפון נייד',
  tablet: 'טאבלט',
  desktop: 'מחשב',
  unknown: 'לא זוהה',
  bot: 'בוט',
};

function BarRow({ label, value, max }) {
  const width = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-700 font-medium">{label}</span>
        <span className="text-slate-500 font-bold">{value.toLocaleString('he-IL')}</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <div className="h-full bg-teal-500 rounded-full" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

function BreakdownCard({ title, icon: Icon, rows, labels, emptyText }) {
  const max = Math.max(...rows.map((r) => r.visitors), 0);
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Icon className="w-4 h-4 text-teal-600" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {rows.length === 0 && <p className="text-sm text-slate-400">{emptyText}</p>}
        {rows.map((row) => (
          <BarRow
            key={row.key}
            label={labels[row.key] || row.key || 'לא זוהה'}
            value={row.visitors}
            max={max}
          />
        ))}
      </CardContent>
    </Card>
  );
}

export default function TrafficBreakdowns({ countries = [], devices = [] }) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <BreakdownCard
        title="מבקרים אמיתיים לפי מדינה"
        icon={Globe}
        rows={countries}
        labels={COUNTRY_LABELS}
        emptyText="אין נתוני מדינה עדיין"
      />
      <BreakdownCard
        title="מבקרים אמיתיים לפי מכשיר"
        icon={Smartphone}
        rows={devices}
        labels={DEVICE_LABELS}
        emptyText="אין נתוני מכשיר עדיין"
      />
    </div>
  );
}