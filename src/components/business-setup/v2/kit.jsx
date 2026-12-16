import React, { useEffect, useId, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Check, ChevronDown, Info, Loader2, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ISRAEL_CITIES } from '@/lib/israelCities';

// Building blocks of the new add-business flow (variant C, Figma 758:1077): cream stepper band,
// 720px column + 280px field checklist, sections with an icon circle, floating-label fields.
// Everything aligns to the right edge of the column (RTL).

// ---------- stepper ----------

export function Stepper({ steps, current, line, allDone = false }) {
  return (
    <div data-v2-top className="rounded-[18px] bg-[var(--ds-surface-cream)] px-4 py-5">
      <ol className="mx-auto flex max-w-[720px] items-center justify-center gap-3 sm:gap-4">
        {steps.map((s, i) => {
          const n = i + 1;
          const done = allDone || n < current;
          const active = !allDone && n === current;
          return (
            <React.Fragment key={s}>
              {i > 0 && <li aria-hidden className={cn('h-[2px] w-8 rounded-full sm:w-20', done || active ? 'bg-[var(--ds-green)]' : 'bg-[rgba(17,69,122,0.15)]')} />}
              <li className="flex items-center gap-2" aria-current={active ? 'step' : undefined}>
                <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-black',
                  done ? 'bg-[var(--ds-green)] text-white' : active ? 'bg-[var(--ds-yellow)] text-[var(--ds-blue)]' : 'border-2 border-[rgba(17,69,122,0.2)] bg-white text-[var(--ds-blue)]')}>
                  {done ? <Check className="h-4 w-4" strokeWidth={3} /> : n}
                </span>
                <span className={cn('whitespace-nowrap text-[14px] max-sm:hidden', active ? 'font-black text-[var(--ds-blue)]' : 'font-semibold text-[var(--ds-ink-muted)]')}>{s}</span>
              </li>
            </React.Fragment>
          );
        })}
      </ol>
      {line && <p className={cn('mt-2.5 text-center text-[13px] font-semibold', allDone ? 'text-[var(--ds-green-text)]' : 'text-[var(--ds-ink-muted)]')}>{line}</p>}
    </div>
  );
}

// ---------- page frame: column + side panel ----------

export function Frame({ panel, children }) {
  return (
    <div className="mx-auto flex w-full max-w-[1048px] items-start gap-12 px-0 pt-8 sm:px-4 lg:pt-10">
      {panel && <aside className="sticky top-6 hidden w-[280px] shrink-0 lg:block">{panel}</aside>}
      <div className="min-w-0 flex-1 lg:max-w-[720px]">{children}</div>
    </div>
  );
}

export function ScreenHead({ title, sub, headRef }) {
  return (
    <header className="mb-7">
      <h2 ref={headRef} tabIndex={-1} className="text-[28px] font-black leading-tight text-[var(--ds-blue)] outline-none sm:text-[34px]">{title}</h2>
      {sub && <p className="mt-2 text-[15px] text-[var(--ds-ink-muted)]">{sub}</p>}
    </header>
  );
}

export function Section({ icon: Icon, title, sub, id, children, className, ...rest }) {
  return (
    <section id={id} {...rest} className={cn('flex scroll-mt-24 flex-col gap-4 border-b border-[rgba(17,69,122,0.1)] py-7 first:pt-0 last:border-b-0', className)}>
      <div className="flex items-start gap-3">
        {Icon && <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--ds-surface-blue)] text-[var(--ds-blue)]"><Icon className="h-[18px] w-[18px]" /></span>}
        <div className="min-w-0">
          <h3 className="text-[18px] font-black leading-snug text-[var(--ds-blue)]">{title}</h3>
          {sub && <p className="mt-0.5 text-[13px] text-[var(--ds-ink-muted)]">{sub}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

// ---------- floating-label field ----------

const boxCls = (focus, invalid) => cn(
  'relative flex min-h-[52px] items-center gap-2.5 rounded-[12px] border bg-white px-3.5 transition-[border-color,box-shadow]',
  invalid ? 'border-[#f08a3c] ring-2 ring-[#f08a3c]/15' : focus ? 'border-2 border-[var(--ds-blue)] px-[13px] ring-4 ring-[var(--ds-blue)]/10' : 'border-[rgba(17,69,122,0.2)]',
);

export function FloatLabel({ label, up, focus, htmlFor }) {
  return (
    <label htmlFor={htmlFor} className={cn('pointer-events-none absolute right-3 z-[1] px-1 transition-all',
      up ? cn('-top-2.5 bg-white text-[12px]', focus ? 'font-bold text-[var(--ds-blue)]' : 'text-[var(--ds-ink-muted)]') : 'top-1/2 -translate-y-1/2 text-[15px] text-[var(--ds-ink-muted)]')}>
      {label}
    </label>
  );
}

export function FloatInput({ label, icon: Icon, value, onChange, invalid, hint, end, dir, className, inputClassName, onFocus, onBlur, ...rest }) {
  const id = useId();
  const [focus, setFocus] = useState(false);
  const up = true; // labels sit on the border, as in the Figma screens (no jump on focus, no clash with the icon)
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className={boxCls(focus, invalid)}>
        <FloatLabel label={label} up={up} focus={focus} htmlFor={id} />
        {Icon && <Icon className="h-[18px] w-[18px] shrink-0 text-[var(--ds-ink-muted)]" />}
        <input
          id={id}
          dir={dir}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => { setFocus(true); onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); onBlur?.(e); }}
          className={cn('h-[50px] min-w-0 flex-1 bg-transparent text-[16px] text-[var(--ds-ink)] outline-none', dir === 'ltr' && 'text-right', inputClassName)}
          {...rest}
        />
        {end}
      </div>
      {hint && <div className="px-1 text-[12.5px] text-[var(--ds-ink-muted)]">{hint}</div>}
    </div>
  );
}

// ---------- notes / strips ----------

export function Strip({ tone = 'blue', icon: Icon = Info, title, children, className }) {
  const t = {
    blue: 'bg-[var(--ds-surface-blue)] text-[var(--ds-blue)]',
    green: 'bg-[#eaf7e4] text-[var(--ds-green-text)] ring-1 ring-[rgba(79,191,38,0.35)]',
    yellow: 'bg-[#fffbeb] text-[var(--ds-blue)] ring-1 ring-[rgba(251,196,3,0.55)]',
    orange: 'bg-[#fff3ea] text-[#b4530f] ring-1 ring-[#f08a3c]/40',
  }[tone];
  return (
    <div className={cn('flex items-start gap-3 rounded-[12px] px-4 py-3 text-[14px] leading-relaxed', t, className)}>
      <Icon className="mt-0.5 h-[18px] w-[18px] shrink-0" />
      <div className="min-w-0">{title && <b className="block">{title}</b>}{children}</div>
    </div>
  );
}

export function NavRow({ onNext, nextLabel = 'המשך', nextIcon: NextIcon = ArrowLeft, onBack, busy, secondary, error }) {
  return (
    <div className="mt-8 flex flex-col gap-3">
      {error && <Strip tone="orange" icon={AlertCircle}>{error}</Strip>}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="button" onClick={onNext} disabled={busy}
          className="ds-btn-clouds inline-flex h-[52px] items-center gap-2.5 rounded-full bg-[var(--ds-blue)] px-8 text-[16px] font-black text-white transition-opacity disabled:opacity-60">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {nextLabel}
          <NextIcon className="h-4 w-4" />
        </button>
        {onBack && (
          <button type="button" onClick={onBack} disabled={busy} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[var(--ds-ink-muted)] hover:text-[var(--ds-blue)]">
            <ArrowRight className="h-4 w-4" />חזרה
          </button>
        )}
        {secondary}
      </div>
    </div>
  );
}

// ---------- field checklist (desktop panel + mobile bar) ----------
// row: { key, label, state: 'done' | 'current' | 'partial' | 'missing' | 'todo', sub, target }

function RowIcon({ state }) {
  if (state === 'done') return <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--ds-green)] text-white"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>;
  if (state === 'partial') return <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--ds-yellow)] bg-[#fffbeb] text-[13px] font-black text-[#b88a00]">!</span>;
  if (state === 'missing') return <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#f08a3c] bg-[#fff3ea] text-[13px] font-black text-[#c2570c]">!</span>;
  if (state === 'current') return <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--ds-blue)]"><span className="h-2.5 w-2.5 rounded-full bg-[var(--ds-blue)]" /></span>;
  if (state === 'off') return <span className="flex h-6 w-6 items-center justify-center"><span className="h-[2px] w-3 rounded-full bg-[rgba(17,69,122,0.25)]" /></span>;
  return <span className="h-6 w-6 rounded-full border-2 border-[rgba(17,69,122,0.2)]" />;
}

const rowSubCls = (state) => (state === 'done' ? 'text-[var(--ds-ink-muted)]' : state === 'partial' ? 'font-semibold text-[#a07800]' : state === 'missing' ? 'font-semibold text-[#c2570c]' : 'text-[var(--ds-ink-muted)]');

function Rows({ rows, onRow }) {
  return (
    <ul className="flex flex-col gap-1">
      {rows.map((r) => (
        <li key={r.key}>
          <button type="button" onClick={() => onRow?.(r)}
            className={cn('flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-start transition-colors',
              r.state === 'current' ? 'border-2 border-[var(--ds-blue)] bg-white' : 'border-2 border-transparent hover:bg-white/70')}>
            <RowIcon state={r.state} />
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-bold text-[var(--ds-blue)]">{r.label}</span>
              {r.sub && <span className={cn('block truncate text-[12.5px]', rowSubCls(r.state))}>{r.sub}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Checklist({ eyebrow, title, rows, optional, onRow, countLabel, footer }) {
  const counted = rows.filter((r) => r.state !== 'off');
  const done = counted.filter((r) => r.state === 'done').length;
  const pct = counted.length ? Math.round((done / counted.length) * 100) : 0;
  const all = done === counted.length;
  return (
    <div className="rounded-[20px] border border-[rgba(17,69,122,0.1)] bg-[#f4f7fb] p-4">
      <div className="px-2">
        {eyebrow && <div className="text-[12px] font-semibold text-[var(--ds-ink-muted)]">{eyebrow}</div>}
        <div className="mt-1 text-[17px] font-black text-[var(--ds-blue)]">{title}</div>
        <div className={cn('mt-1.5 text-[13px] font-bold', all ? 'text-[var(--ds-green-text)]' : 'text-[var(--ds-blue)]')}>
          {countLabel || (all ? `${done} מתוך ${counted.length} · אפשר להמשיך` : `${done} מתוך ${counted.length} שדות חובה`)}
        </div>
        <div className="mt-2 h-[5px] overflow-hidden rounded-full bg-[rgba(17,69,122,0.1)]">
          <div className="ms-auto h-full rounded-full bg-[var(--ds-green)] transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="mt-4"><Rows rows={rows} onRow={onRow} /></div>
      {optional && (
        <div className="mt-3 border-t border-[rgba(17,69,122,0.1)] px-2 pt-3">
          <div className="text-[12px] font-bold text-[var(--ds-ink-muted)]">רשות</div>
          <div className="text-[12.5px] text-[var(--ds-ink-muted)]">{optional}</div>
          <div className="mt-2 text-[12px] text-[#9fb2c8]">לחיצה על שורה מקפיצה לשדה</div>
        </div>
      )}
      {footer && <div className="mt-3 border-t border-[rgba(17,69,122,0.1)] px-2 pt-3 text-[12.5px] text-[var(--ds-ink-muted)]">{footer}</div>}
    </div>
  );
}

// mobile: a collapsed bar under the stepper; opens by itself when "המשך" finds missing fields
export function ChecklistBar({ rows, open, setOpen, onRow }) {
  const done = rows.filter((r) => r.state === 'done').length;
  const missing = rows.some((r) => r.state === 'missing');
  return (
    <div className="lg:hidden">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className={cn('flex w-full items-center gap-3 rounded-[14px] border px-4 py-3 text-start', missing ? 'border-[#f08a3c]/50 bg-[#fff3ea]' : 'border-[rgba(17,69,122,0.12)] bg-[#f4f7fb]')}>
        <span className={cn('text-[14px] font-black', missing ? 'text-[#c2570c]' : 'text-[var(--ds-blue)]')}>{missing ? 'חסרים שדות' : `${done}/${rows.length} שדות חובה מולאו`}</span>
        <span className="h-[5px] flex-1 overflow-hidden rounded-full bg-[rgba(17,69,122,0.1)]"><span className="ms-auto block h-full rounded-full bg-[var(--ds-green)]" style={{ width: `${rows.length ? (done / rows.length) * 100 : 0}%` }} /></span>
        <ChevronDown className={cn('h-4 w-4 text-[var(--ds-blue)] transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="mt-2 rounded-[14px] bg-[#f4f7fb] p-2"><Rows rows={rows} onRow={(r) => { setOpen(false); onRow?.(r); }} /></div>}
    </div>
  );
}

// ---------- choice chip / tile ----------

export function ChoiceChip({ on, onClick, children, className }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={cn('inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-[14px] font-bold transition-colors',
        on ? 'border-[var(--ds-blue)] bg-[var(--ds-blue)] text-white' : 'border-[rgba(17,69,122,0.2)] bg-white text-[var(--ds-blue)] hover:border-[var(--ds-blue)]', className)}>
      {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
      {children}
    </button>
  );
}

// ---------- city and street ----------

const norm = (s) => (s || '').replace(/[\s\-'"״׳]/g, '');
// names that start with what was typed come first, the shorter first
const search = (names, q, max) => {
  const n = norm(q);
  if (!n) return [];
  const byLen = (a, b) => a.length - b.length || a.localeCompare(b, 'he');
  const starts = names.filter((c) => norm(c).startsWith(n)).sort(byLen);
  const has = names.filter((c) => !norm(c).startsWith(n) && norm(c).includes(n)).sort(byLen);
  return [...starts, ...has].slice(0, max);
};

// text field with a list under it: click, or arrows + Enter
function Suggest({ label, text, onText, options, onPick, listTitle, onLeave, end, ...rest }) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const pick = (o) => { onPick(o); setOpen(false); setAt(-1); };
  const onKeyDown = (e) => {
    if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!options.length) return;
      e.preventDefault(); setOpen(true);
      setAt((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
    } else if (e.key === 'Enter' && open && options.length) { e.preventDefault(); pick(options[at] || options[0]); }
  };
  const shown = open && options.length > 0;
  return (
    <div className="relative">
      <FloatInput label={label} icon={MapPin} value={text} autoComplete="off" role="combobox" aria-expanded={shown} {...rest}
        onChange={(v) => { onText(v); setOpen(true); setAt(-1); }}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onBlur={() => { setOpen(false); onLeave?.(); }}
        onKeyDown={onKeyDown} end={end} />
      {shown && (
        <div className="absolute inset-x-0 top-[56px] z-20 max-h-72 overflow-y-auto rounded-[12px] border border-[rgba(17,69,122,0.15)] bg-white py-1 shadow-[0_12px_30px_rgba(17,69,122,0.15)]">
          {listTitle && <div className="px-4 pb-1 pt-2 text-[12px] font-bold text-[var(--ds-ink-muted)]">{listTitle}</div>}
          <ul role="listbox">
            {options.map((o, i) => (
              <li key={o} role="option" aria-selected={i === at}>
                <button type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)}
                  className={cn('block w-full px-4 py-2.5 text-start text-[15px] text-[var(--ds-ink)] hover:bg-[var(--ds-surface-blue)]', i === at && 'bg-[var(--ds-surface-blue)]')}>{o}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const COMMON_CITIES = ['ירושלים', 'בני ברק', 'בית שמש', 'מודיעין עילית', 'ביתר עילית', 'אלעד', 'אשדוד', 'פתח תקווה', 'נתניה', 'חיפה', 'צפת', 'חריש'].filter((c) => ISRAEL_CITIES.includes(c));

// one city, only from the list. `value` is the chosen city; what is typed but not in the list is never saved.
export function CityPick({ label = 'עיר', value, onChange, invalid, placeholder = 'הקלידו או בחרו מהרשימה', clearOnPick = false }) {
  const [text, setText] = useState(value || '');
  const [left, setLeft] = useState(false);
  useEffect(() => { if (!clearOnPick && value) setText(value); }, [value, clearOnPick]);
  const options = useMemo(() => (norm(text) ? search(ISRAEL_CITIES, text, 30) : COMMON_CITIES), [text]);
  const pick = (c) => { onChange(c); setText(clearOnPick ? '' : c); };
  const unknown = left && !!norm(text) && !value;
  return (
    <Suggest label={label} text={text} placeholder={placeholder} options={options} listTitle={norm(text) ? null : 'ערים נפוצות'}
      invalid={invalid || unknown}
      hint={unknown ? <span className="font-semibold text-[#c2570c]">{options.length ? 'בחרו את העיר מהרשימה.' : 'לא מצאנו עיר בשם הזה. כדאי לבדוק את הכתיב.'}</span> : null}
      onText={(v) => {
        setText(v); setLeft(false);
        if (clearOnPick) return;
        // a full city name typed by hand counts, also without a click on the list
        const exact = ISRAEL_CITIES.find((c) => norm(c) === norm(v)) || '';
        if (exact !== (value || '')) onChange(exact);
      }}
      onPick={pick}
      onLeave={() => { setLeft(true); if (!value && norm(text) && options.length === 1) pick(options[0]); }}
      end={<ChevronDown className="pointer-events-none h-4 w-4 shrink-0 text-[var(--ds-ink-muted)]" />} />
  );
}

const streetsCache = {};
const loadStreets = (city) => {
  if (!streetsCache[city]) {
    streetsCache[city] = fetch(`https://data.gov.il/api/3/action/datastore_search?resource_id=9ad3862c-8391-4b2f-84a4-2d4c68625f4b&limit=5000&filters={"שם_ישוב":"${encodeURIComponent(city.replace(/"/g, '\\"'))}"}`)
      .then((r) => r.json())
      .then((d) => [...new Set((d?.result?.records || []).map((x) => (x.שם_רחוב || '').trim()).filter(Boolean))])
      .catch(() => { delete streetsCache[city]; return []; });
  }
  return streetsCache[city];
};

// always a free text field; the government street list of the city only helps (it may be missing a new street, or be down)
export function StreetPick({ city, value, onChange, invalid }) {
  const [streets, setStreets] = useState([]);
  useEffect(() => {
    let live = true;
    setStreets([]);
    if (city) loadStreets(city).then((s) => { if (live) setStreets(s); });
    return () => { live = false; };
  }, [city]);
  const options = useMemo(() => search(streets, value, 12).filter((s) => s !== value), [streets, value]);
  return <Suggest label="רחוב" text={value} placeholder="שם הרחוב" options={options} invalid={invalid} onText={onChange} onPick={onChange} />;
}

// after "המשך" / "חזרה": bring the form itself to the top of the screen, under the sticky site header (her call 16.12.2026)
export function scrollToForm() {
  requestAnimationFrame(() => {
    const el = document.querySelector('[data-v2-top]');
    if (!el) return;
    const header = document.querySelector('header.sticky')?.offsetHeight || 0;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - header - 16), behavior: 'smooth' });
  });
}

// scroll a field into view and focus its first input (used by the checklist rows)
export function jumpTo(target) {
  if (!target) return;
  const el = document.getElementById(target);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => el.querySelector('input, textarea, [contenteditable="true"], button')?.focus({ preventScroll: true }), 350);
}
