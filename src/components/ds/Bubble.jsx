import React from 'react';
import { cn } from '@/lib/utils';

// Floating info pill on hero images: "פתוח עכשיו · א׳-ה׳ 09:00 – 18:00"
export default function Bubble({ status, children, className }) {
  const dot = status === 'open' ? 'bg-[var(--ds-green)]' : status === 'closed' ? 'bg-[var(--ds-danger)]' : null;
  return (
    <span className={cn('inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 ds-xs font-semibold text-[var(--ds-ink)] shadow-[var(--ds-shadow-card)]', className)}>
      {dot && <span className={cn('h-2 w-2 rounded-full', dot)} aria-hidden />}
      {children}
    </span>
  );
}
