import React, { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

// Shape proportions in em (see .ds-hl in ds.css)
const HL_HEIGHT = 1.222;
const HL_SLANT = 0.108; // horizontal inset per side ÷ height
const HL_RADIUS = 0.127;

// Polygon with every corner rounded by r (quadratic curve through the corner)
function roundedPath(points, r) {
  const n = points.length;
  const at = (a, b, d) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [a[0] + ((b[0] - a[0]) * d) / len, a[1] + ((b[1] - a[1]) * d) / len];
  };
  let d = '';
  points.forEach((p, i) => {
    const prev = points[(i - 1 + n) % n];
    const next = points[(i + 1) % n];
    const a = at(p, prev, r);
    const b = at(p, next, r);
    d += `${i ? 'L' : 'M'}${a[0]},${a[1]} Q${p[0]},${p[1]} ${b[0]},${b[1]} `;
  });
  return d + 'Z';
}

// Yellow rounded trapezoid behind the highlighted word, green dot on its top edge.
// Measures its own box so the SVG stays exact at any width and font size.
export function Highlight({ children, dot = true, pulse = true, className }) {
  const ref = useRef(null);
  const [box, setBox] = useState(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setBox({ w: el.offsetWidth, em: parseFloat(getComputedStyle(el).fontSize) });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  let path = null;
  if (box && box.w) {
    const h = HL_HEIGHT * box.em;
    const s = HL_SLANT * h;
    path = roundedPath([[s, 0], [box.w - s, 0], [box.w, h], [0, h]], HL_RADIUS * box.em);
  }

  return (
    <span ref={ref} className={cn('ds-hl', className)}>
      {path && (
        <svg aria-hidden className="ds-hl__shape" viewBox={`0 0 ${box.w} ${HL_HEIGHT * box.em}`} preserveAspectRatio="none">
          <path d={path} />
        </svg>
      )}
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
        {subtitle && <p className="ds-xs mt-2 text-[var(--ds-ink-muted)]"><span className="max-sm:hidden">· </span>{subtitle}</p>}
      </div>
      {link && (() => {
        // soft pill + yellow arrow disc; the arrow slides left on hover. Internal paths navigate inside the app.
        const cls = 'group inline-flex min-h-11 items-center gap-2.5 rounded-full bg-[var(--ds-surface-blue)] py-1.5 pe-2 ps-4 text-[14px] font-bold text-[var(--ds-blue)] transition-colors hover:bg-[#dfe8f3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-yellow)] focus-visible:ring-offset-2';
        const inner = (
          <>
            {linkLabel}
            <span aria-hidden className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--ds-yellow)] transition-transform group-hover:-translate-x-0.5"><ArrowLeft className="h-4 w-4" /></span>
          </>
        );
        return /^(https?:|#)/.test(link)
          ? <a href={link} className={cls}>{inner}</a>
          : <Link to={link} className={cls}>{inner}</Link>;
      })()}
    </div>
  );
}
