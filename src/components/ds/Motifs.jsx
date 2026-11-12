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

// Logo mark (Figma header logo): yellow bag, blue smile with open ring ends, green dot on the top-right corner
export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 100 94" className={className} aria-hidden>
      <path d="M14 6h72c5 0 9 4 9.5 9l4.4 66c.4 6.6-4.8 12.2-11.4 12.2H11.5C4.9 93.2-.3 87.6.1 81L4.5 15C5 10 9 6 14 6z" fill="var(--ds-yellow)" />
      <path d="M24 26c5 17 15 25 26 25s21-8 26-25" fill="none" stroke="var(--ds-blue)" strokeWidth="4.2" strokeLinecap="round" />
      <circle cx="24" cy="23" r="4.3" fill="white" stroke="var(--ds-blue)" strokeWidth="2.6" />
      <circle cx="76" cy="23" r="4.3" fill="white" stroke="var(--ds-blue)" strokeWidth="2.6" />
      <circle cx="92" cy="7" r="6.5" fill="var(--ds-green)" />
    </svg>
  );
}

// Full logo: wordmark "מ׳חדש" (bars under מ ח ד, as in the Figma logo) + mark
export function Logo({ className, markClassName }) {
  const bar = 'relative after:absolute after:bottom-[-0.12em] after:left-1/2 after:h-[0.07em] after:w-[0.32em] after:-translate-x-1/2 after:rounded-full after:bg-current';
  return (
    <span className={cn('inline-flex items-center gap-[0.25em] font-black leading-none text-[var(--ds-blue)]', className)} aria-label="מ׳חדש" role="img">
      <LogoMark className={cn('h-[1.15em] w-auto shrink-0', markClassName)} />
      <span aria-hidden className="tracking-[-0.02em]">
        <span className={bar}>מ</span>׳<span className={bar}>ח</span><span className={bar}>ד</span>ש
      </span>
    </span>
  );
}
