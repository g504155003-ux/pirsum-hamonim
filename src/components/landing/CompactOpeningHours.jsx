import React from 'react';
import { Clock } from 'lucide-react';
import { DAYS, normalizeOpeningHours, formatRanges } from '@/lib/openingHoursUtils';

const SHORT = { sunday: 'א׳', monday: 'ב׳', tuesday: 'ג׳', wednesday: 'ד׳', thursday: 'ה׳', friday: 'ו׳', saturday: 'שבת' };

/** מציג שעות פתיחה בצורה מצומצמת — ימים רצופים עם אותן שעות מאוחדים לטווח */
export default function CompactOpeningHours({ hours }) {
  const oh = normalizeOpeningHours(hours);
  const groups = [];

  for (const d of DAYS) {
    const text = formatRanges(oh[d.key]);
    const last = groups[groups.length - 1];
    if (last && last.text === text) last.end = d.key;
    else groups.push({ start: d.key, end: d.key, text });
  }

  const parts = groups.map((g) => {
    const days = g.start === g.end ? SHORT[g.start] : `${SHORT[g.start]}–${SHORT[g.end]}`;
    return `${days} ${g.text}`;
  });

  if (!parts.length) return null;

  return (
    <div className="flex items-start gap-2">
      <Clock className="w-5 h-5 flex-shrink-0 mt-0.5" />
      <span className="leading-snug">{parts.join(' · ')}</span>
    </div>
  );
}