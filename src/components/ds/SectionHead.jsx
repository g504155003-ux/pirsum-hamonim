import React from 'react';
import { cn } from '@/lib/utils';
// Yellow trapezoid behind the highlighted word, green dot on its top-left corner.
// Geometry lives in .ds-hl (ds.css) and scales with the heading's font size.
export function Highlight({ children, dot = true, pulse = true, className }) {
  return (
    <span className={cn('ds-hl', className)}>
      {children}
      {dot && <span aria-hidden className={cn('ds-hl__dot', pulse && 'ds-hl__dot--pulse')} />}
    </span>
  );
}

// title: plain text, highlight: the emphasised word (after the title, as in the designs)
export default function SectionHead({ title, highlight, highlightFirst = false, subtitle, link, linkLabel, as: H = 'h2', align = 'start', className }) {
  const hl = highlight ? <Highlight>{highlight}</Highlight> : null;
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-x-6 gap-y-2', align === 'center' && 'flex-col items-center text-center', className)}>
      <div>
        <H className="ds-h1 text-[var(--ds-ink)]">
          {highlightFirst ? <>{hl} {title}</> : <>{title} {hl}</>}
        </H>
        {subtitle && <p className="ds-xs mt-2 text-[var(--ds-ink-muted)]">· {subtitle}</p>}
      </div>
      {link && (
        <a href={link} className="ds-sm font-semibold text-[var(--ds-ink)] hover:underline">
          {linkLabel} ←
        </a>
      )}
    </div>
  );
}
