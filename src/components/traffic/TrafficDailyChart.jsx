import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

export default function TrafficDailyChart({ daily }) {
  const data = (daily || []).map((d) => ({
    ...d,
    label: `${d.day.slice(8, 10)}/${d.day.slice(5, 7)}`,
  }));

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-bold text-slate-900">מבקרים אמיתיים מול בוטים — לפי יום</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="label" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
            <Tooltip
              formatter={(value, name) => [Number(value).toLocaleString('he-IL'), name]}
              labelFormatter={(l) => `תאריך: ${l}`}
            />
            <Legend />
            <Bar dataKey="humanVisitors" name="מבקרים אמיתיים" fill="#0d9488" radius={[3, 3, 0, 0]} />
            <Bar dataKey="botHits" name="בוטים" fill="#cbd5e1" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}