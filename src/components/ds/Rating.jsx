import React from 'react';
import { cn } from '@/lib/utils';
import Card from './Card';
import Button from './Button';

export function Stars({ value = 5, className }) {
  const full = Math.round(value);
  return (
    <span className={cn('tracking-tight text-[var(--ds-yellow)]', className)} aria-label={`${value} מתוך 5`}>
      {'★'.repeat(full)}<span className="text-[var(--ds-border)]">{'★'.repeat(5 - full)}</span>
    </span>
  );
}

// Compact pill: ★ 4.9 · 128 המלצות
export function RatingPill({ average, count, className }) {
  if (!count) return null;
  return (
    <span className={cn('inline-flex items-center gap-2 rounded-[14px] bg-white px-4 py-2.5 text-[15px] shadow-[var(--ds-shadow-card)]', className)}>
      <b className="text-[17px] text-[var(--ds-ink)]">{average.toFixed(1)} ★</b>
      <span className="text-[var(--ds-ink-muted)]">· {count} המלצות מהקהילה</span>
    </span>
  );
}

// ratings: array of numbers 1–5
export function RatingSummary({ ratings = [], onWrite, className }) {
  if (!ratings.length) return null;
  const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length;
  const dist = [5, 4, 3, 2, 1].map((s) => [s, Math.round((ratings.filter((r) => r === s).length / ratings.length) * 100)]);
  return (
    <Card className={cn('flex flex-col gap-4 p-6', className)}>
      <div className="flex items-end gap-3">
        <span className="text-[44px] font-black leading-none">{avg.toFixed(1)}</span>
        <div>
          <Stars value={avg} />
          <p className="ds-xs text-[var(--ds-ink-muted)]">{ratings.length} המלצות מאומתות</p>
        </div>
      </div>
      <ul className="flex flex-col gap-1.5">
        {dist.map(([s, pct]) => (
          <li key={s} className="flex items-center gap-2 ds-xs">
            <span className="w-7 shrink-0">{s} ★</span>
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--ds-surface-blue)]">
              <span className="block h-full rounded-full bg-[var(--ds-yellow)]" style={{ width: `${pct}%` }} />
            </span>
            <span className="w-9 shrink-0 text-start text-[var(--ds-ink-muted)]">{pct}%</span>
          </li>
        ))}
      </ul>
      {onWrite && <Button onClick={onWrite} className="w-full">כתבו המלצה</Button>}
    </Card>
  );
}

export function ReviewCard({ name, rating, text, meta, verified, className }) {
  const initials = (name || '').split(' ').map((w) => w[0]).slice(0, 2).join('');
  return (
    <Card className={cn('flex flex-col gap-3 p-5', className)}>
      <div className="flex items-center justify-between">
        <Stars value={rating} />
        {verified && <span className="rounded-full bg-[var(--ds-green-tint)] px-2 py-0.5 text-[11px] font-bold text-[var(--ds-green-text)]">✓ מאומת</span>}
      </div>
      <p className="ds-body flex-1">״{text}״</p>
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--ds-surface-blue)] ds-xs font-bold">{initials}</span>
        <div>
          <p className="ds-sm font-bold">{name}</p>
          {meta && <p className="ds-xs text-[var(--ds-ink-muted)]">{meta}</p>}
        </div>
      </div>
    </Card>
  );
}
