import React from 'react';
import { cn } from '@/lib/utils';

const TONES = {
  yellow: 'bg-[var(--ds-yellow)] text-[var(--ds-blue)]',
  green: 'bg-[var(--ds-green-tint)] text-[var(--ds-green-text)]',
  blue: 'bg-[var(--ds-blue)] text-white',
  soft: 'bg-[var(--ds-surface-blue)] text-[var(--ds-blue)]',
  danger: 'bg-[var(--ds-danger)] text-white',
};

// Small status tag: "מבצע", "חדש", "הכי נבחר", "תקף עד 30.10"
export default function Badge({ tone = 'yellow', className, children }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-bold leading-5', TONES[tone], className)}>
      {children}
    </span>
  );
}
