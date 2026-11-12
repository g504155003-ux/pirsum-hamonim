import React from 'react';
import { cn } from '@/lib/utils';

// Base card. tone: white (soft shadow) | blue (solid brand) | soft (blue tint) | cream (yellow tint)
export default function Card({ as: Comp = 'div', tone = 'white', className, children, ...props }) {
  return (
    <Comp
      className={cn(
        'rounded-[var(--ds-r-lg)]',
        tone === 'white' && 'border border-[var(--ds-border-soft)] bg-white shadow-[var(--ds-shadow-card)]',
        tone === 'blue' && 'bg-[var(--ds-blue)] text-white',
        tone === 'soft' && 'bg-[var(--ds-surface-blue)]',
        tone === 'cream' && 'bg-[var(--ds-surface-cream)]',
        className
      )}
      {...props}
    >
      {children}
    </Comp>
  );
}
