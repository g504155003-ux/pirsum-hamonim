import React from 'react';
import { cn } from '@/lib/utils';

// Filter / tab chip. Active = solid blue, idle = white with soft border.
export default function Chip({ active = false, className, children, ...props }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 items-center rounded-full px-4 text-[13px] font-semibold transition-colors',
        active
          ? 'bg-[var(--ds-blue)] text-white'
          : 'bg-white text-[var(--ds-blue)] border border-[var(--ds-border-soft)] hover:border-[var(--ds-blue)]',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
