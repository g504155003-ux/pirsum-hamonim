import React from 'react';
import { cn } from '@/lib/utils';

const VARIANTS = {
  primary: 'bg-[var(--ds-blue)] text-white hover:bg-[#0d3866]',
  yellow: 'bg-[var(--ds-yellow)] text-[var(--ds-blue)] hover:bg-[#e8b500]',
  soft: 'bg-[var(--ds-surface-blue)] text-[var(--ds-blue)] hover:bg-[#dfe8f3]',
  outline: 'bg-white text-[var(--ds-blue)] border border-[var(--ds-border-soft)] hover:border-[var(--ds-blue)]',
  whatsapp: 'bg-[var(--ds-green)] text-white hover:bg-[#45a821]',
  ghost: 'bg-transparent text-[var(--ds-blue)] hover:bg-[var(--ds-blue-tint)]',
};

const SIZES = {
  sm: 'h-9 px-4 text-[13px]',
  md: 'h-11 px-5 text-[15px]',
  lg: 'h-[51px] px-7 text-[16px]',
};

export default function Button({ as: Comp = 'button', variant = 'primary', size = 'md', pill = true, arrow = false, className, children, ...props }) {
  return (
    <Comp
      className={cn(
        'inline-flex items-center justify-center gap-2 font-bold whitespace-nowrap transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-yellow)] focus-visible:ring-offset-2',
        'disabled:opacity-50 disabled:pointer-events-none',
        pill ? 'rounded-full' : 'rounded-[var(--ds-r-sm)]',
        VARIANTS[variant], SIZES[size], className
      )}
      {...props}
    >
      {children}
      {arrow && <span aria-hidden>←</span>}
    </Comp>
  );
}
