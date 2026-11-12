import React from 'react';
import { cn } from '@/lib/utils';

// שקית — yellow trapezoid with rounded corners
export function Bag({ className, color = 'var(--ds-yellow)' }) {
  return (
    <svg viewBox="0 0 236 200" className={className} aria-hidden>
      <path d="M38 0h160c11 0 20 8 21 19l17 158c1 12-8 23-20 23H20C8 200-1 189 0 177L17 19C18 8 27 0 38 0z" fill={color} />
    </svg>
  );
}

// חיוך — the bag handle
export function Smile({ className, color = 'var(--ds-blue)' }) {
  return (
    <svg viewBox="0 0 236 76" className={className} aria-hidden>
      <path d="M13 13c20 40 60 57 105 57s85-17 105-57" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" />
      <circle cx="13" cy="13" r="9" fill="white" stroke={color} strokeWidth="5" />
      <circle cx="223" cy="13" r="9" fill="white" stroke={color} strokeWidth="5" />
    </svg>
  );
}

// נקודה — green update dot with halo
export function Dot({ pulse = false, className }) {
  return <span className={cn('ds-dot', pulse && 'ds-dot--pulse', className)} aria-hidden />;
}

// Logo mark: bag + smile + dot
export function LogoMark({ className }) {
  return (
    <span className={cn('relative inline-block', className)} aria-hidden>
      <Bag className="h-full w-full" />
      <Smile className="absolute inset-x-[18%] top-[22%] w-[64%]" />
      <Dot className="absolute -top-2 -left-2 scale-75" />
    </span>
  );
}
