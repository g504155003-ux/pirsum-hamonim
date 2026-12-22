import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronDown, ChevronLeft, LayoutGrid, Search, X } from 'lucide-react';
import { getIconByKey } from '@/lib/iconMap';
import { categoryIconFor } from '@/lib/categoryIcons';
import { cn } from '@/lib/utils';
import { useCategoryTree, superUrl, subUrl } from './useCategoryTree';

// Category icon: the brand icon when there is one, otherwise the category's own icon in a soft tile
export function CatIcon({ sc, className }) {
  const svg = categoryIconFor(sc.name);
  if (svg) return <img src={`/ds/categories/${svg}.svg`} alt="" className={cn('h-10 w-10 shrink-0', className)} />;
  const Icon = getIconByKey(sc.icon) || LayoutGrid;
  return (
    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--ds-surface-blue)] text-[var(--ds-blue)]', className)}>
      <Icon className="h-5 w-5" />
    </span>
  );
}

const firstLetter = (name) => {
  const clean = name.replace(/^[^\p{L}\p{N}]+/u, '');
  return (clean[0] || '#').toUpperCase();
};

/**
 * The "all categories" panel: tabs "לפי תחום" / "לפי א-ב" and a search box.
 *  layout "wide"    — categories on one side, the chosen category's sub-categories on the other (menu, dialog)
 *  layout "compact" — one column; a category opens its sub-categories under it (sheet, side menu)
 *  hoverSelect      — in the wide layout, hovering a category selects it
 */
export default function CategoryExplorer({ layout = 'compact', hoverSelect = false, onNavigate, className, bodyClassName, hideCounts = false }) {
  const { supers, isLoading } = useCategoryTree();
  const [tab, setTab] = useState('fields'); // fields | alpha
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState(null);
  const letterRefs = useRef({});

  const wide = layout === 'wide';
  const active = supers.find((s) => s.id === activeId) || supers[0];

  // every category and sub-category as one flat list (for search and for the א-ב view)
  const entries = useMemo(() => {
    const out = [];
    supers.forEach((sc) => {
      out.push({ key: `s-${sc.id}`, name: sc.name, parent: null, url: superUrl(sc.name), count: sc.count });
      sc.subs.forEach((sub) => out.push({ key: `s-${sc.id}-${sub.name}`, name: sub.name, parent: sc.name, url: subUrl(sc.name, sub.name) }));
    });
    return out.sort((a, b) => a.name.localeCompare(b.name, 'he'));
  }, [supers]);

  const q = query.trim();
  const results = useMemo(() => (q ? entries.filter((e) => e.name.includes(q) || (e.parent && e.parent.includes(q))).slice(0, 60) : []), [entries, q]);

  const groups = useMemo(() => {
    const map = new Map();
    entries.forEach((e) => {
      const l = firstLetter(e.name);
      if (!map.has(l)) map.set(l, []);
      map.get(l).push(e);
    });
    return [...map.entries()];
  }, [entries]);

  const go = () => onNavigate?.();

  const EntryRow = ({ e }) => (
    <Link to={e.url} onClick={go} className="flex min-h-11 items-center gap-2 rounded-[12px] px-3 py-2 text-[15px] text-[var(--ds-blue)] transition-colors hover:bg-[var(--ds-surface-blue)]">
      <span className={cn('min-w-0 flex-1 truncate', !e.parent && 'font-bold')}>{e.name}</span>
      <span className="shrink-0 text-[12px] text-[var(--ds-ink-muted)]">{e.parent ? e.parent : 'תחום'}</span>
    </Link>
  );

  const FieldsWide = () => (
    <div className="grid min-h-0 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <ul className="grid min-h-0 grid-cols-1 content-start gap-1 overflow-y-auto sm:grid-cols-2 lg:max-h-[min(58vh,520px)]">
        {supers.map((sc) => {
          const on = sc.id === active?.id;
          return (
            <li key={sc.id}>
              <Link
                to={superUrl(sc.name)}
                onClick={go}
                onMouseEnter={hoverSelect ? () => setActiveId(sc.id) : undefined}
                onFocus={() => setActiveId(sc.id)}
                className={cn('flex w-full items-center gap-3 rounded-[14px] px-2.5 py-2 text-start transition-colors', on ? 'bg-[#fef3cd]' : 'hover:bg-[var(--ds-surface-blue)]')}
              >
                <CatIcon sc={sc} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold leading-tight text-[var(--ds-blue)]">{sc.name}</span>
                  {!hideCounts && <span className="block text-[12px] text-[var(--ds-ink-muted)]">{sc.count} עסקים</span>}
                </span>
                {on && <ChevronLeft className="h-4 w-4 shrink-0 text-[var(--ds-blue)]" />}
              </Link>
            </li>
          );
        })}
      </ul>
      {active && (
        <div className="min-h-0 overflow-y-auto lg:max-h-[min(58vh,520px)] lg:border-s lg:border-[var(--ds-border-soft)] lg:ps-6">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div className="flex items-center gap-3">
              <CatIcon sc={active} className="h-12 w-12" />
              <h3 className="text-[24px] font-black leading-tight text-[var(--ds-blue)]">{active.name}</h3>
            </div>
            <Link to={superUrl(active.name)} onClick={go} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--ds-blue)] hover:underline">
              לכל העסקים בתחום <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
          {active.subs.length ? (
            <div className="flex flex-wrap gap-2">
              {active.subs.map((sub) => (
                <Link key={sub.name} to={subUrl(active.name, sub.name)} onClick={go} className="rounded-full border border-[var(--ds-border-soft)] bg-white px-4 py-2 text-[14px] text-[var(--ds-blue)] transition-colors hover:border-[var(--ds-blue)] hover:bg-[var(--ds-surface-blue)]">
                  {sub.name}
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-[14px] text-[var(--ds-ink-muted)]">כל העסקים בתחום מוצגים בעמוד התחום.</p>
          )}
        </div>
      )}
    </div>
  );

  const FieldsCompact = () => (
    <ul className="space-y-1">
      {supers.map((sc) => {
        const open = sc.id === activeId;
        return (
          <li key={sc.id}>
            <div className={cn('flex items-stretch overflow-hidden rounded-[14px]', open && 'bg-[#fef3cd]')}>
              <Link to={superUrl(sc.name)} onClick={go} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 px-2.5 py-1.5 text-start hover:bg-[var(--ds-surface-blue)]">
                <CatIcon sc={sc} className="h-9 w-9" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold leading-tight text-[var(--ds-blue)]">{sc.name}</span>
                  {!hideCounts && <span className="block text-[12px] text-[var(--ds-ink-muted)]">{sc.count} עסקים</span>}
                </span>
              </Link>
              {sc.subs.length > 0 && (
                <button
                  type="button"
                  aria-expanded={open}
                  aria-label={open ? `סגירת תתי התחומים של ${sc.name}` : `פתיחת תתי התחומים של ${sc.name}`}
                  onClick={() => setActiveId(open ? '__none__' : sc.id)}
                  className="flex w-12 items-center justify-center text-[var(--ds-blue)] hover:bg-[var(--ds-surface-blue)]"
                >
                  <ChevronDown className={cn('h-5 w-5 transition-transform', open && 'rotate-180')} />
                </button>
              )}
            </div>
            {open && sc.subs.length > 0 && (
              <div className="flex flex-wrap gap-2 px-2 pb-2 pt-2">
                {sc.subs.map((sub) => (
                  <Link key={sub.name} to={subUrl(sc.name, sub.name)} onClick={go} className="rounded-full border border-[var(--ds-border-soft)] bg-white px-3.5 py-1.5 text-[14px] text-[var(--ds-blue)] hover:border-[var(--ds-blue)] hover:bg-[var(--ds-surface-blue)]">
                    {sub.name}
                  </Link>
                ))}
                <Link to={superUrl(sc.name)} onClick={go} className="inline-flex items-center gap-1 px-2 py-1.5 text-[14px] font-semibold text-[var(--ds-blue)] hover:underline">
                  לכל העסקים בתחום <ArrowLeft className="h-4 w-4" />
                </Link>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  const Alpha = () => (
    <div>
      <div className="sticky top-0 z-10 -mx-1 mb-2 flex flex-wrap gap-1 bg-white px-1 pb-2" role="navigation" aria-label="קפיצה לפי אות">
        {groups.map(([l]) => (
          <button
            key={l}
            type="button"
            onClick={() => letterRefs.current[l]?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[var(--ds-surface-blue)] text-[14px] font-bold text-[var(--ds-blue)] hover:bg-[var(--ds-yellow)]"
          >
            {l}
          </button>
        ))}
      </div>
      {groups.map(([l, list]) => (
        <section key={l} ref={(el) => { letterRefs.current[l] = el; }} className="scroll-mt-12">
          <h3 className="px-3 pb-1 pt-3 text-[13px] font-black text-[var(--ds-ink-muted)]">{l}</h3>
          {list.map((e) => <EntryRow key={e.key} e={e} />)}
        </section>
      ))}
    </div>
  );

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div role="tablist" aria-label="תצוגה" className="flex gap-1 rounded-full bg-[var(--ds-surface-blue)] p-1 sm:w-64 sm:shrink-0">
          {[['fields', 'לפי תחום'], ['alpha', 'לפי א-ב']].map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn('h-9 flex-1 rounded-full text-[14px] font-bold transition-colors', tab === k ? 'bg-[var(--ds-blue)] text-white' : 'text-[var(--ds-blue)] hover:bg-white/70')}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="relative flex-1">
          <span className="sr-only">חיפוש תחום</span>
          <Search aria-hidden className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ds-ink-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חיפוש תחום"
            className="h-11 w-full rounded-[14px] border border-[var(--ds-border-soft)] bg-white pe-9 ps-9 text-[15px] text-[var(--ds-blue)] placeholder:text-[var(--ds-ink-muted)] focus:border-[var(--ds-blue)] focus:outline-none focus:ring-2 focus:ring-[var(--ds-yellow)]"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="ניקוי החיפוש" className="absolute end-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--ds-blue)] hover:bg-[var(--ds-surface-blue)]">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
      </div>

      <div className={cn('min-h-0 flex-1 overflow-y-auto', bodyClassName)}>
        {isLoading ? (
          <p className="px-3 py-6 text-[14px] text-[var(--ds-ink-muted)]">טוענים תחומים…</p>
        ) : q ? (
          results.length ? results.map((e) => <EntryRow key={e.key} e={e} />) : <p className="px-3 py-6 text-[14px] text-[var(--ds-ink-muted)]">לא נמצא תחום בשם הזה. אפשר לנסות מילה אחרת.</p>
        ) : tab === 'alpha' ? (
          <Alpha />
        ) : wide ? (
          <FieldsWide />
        ) : (
          <FieldsCompact />
        )}
      </div>
    </div>
  );
}
