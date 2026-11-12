import React from 'react';
import { cn } from '@/lib/utils';
import { Dot } from './Motifs';

// Yellow trapezoid behind the highlighted word, green dot on its corner (Figma "Section head").
export function Highlight({ children, dot = true, className }) {
  return (
    <span className={cn('relative z-0 inline-block px-[0.18em]', className)}>
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-[0.02em] top-[0.12em] -z-10 bg-[var(--ds-yellow)]"
        style={{ clipPath: 'polygon(7% 0, 100% 0, 100% 100%, 0 100%)' }}
      />
      {children}
      {dot && <Dot pulse className="absolute -left-[0.45em] -top-[0.45em] scale-[0.8]" />}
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
