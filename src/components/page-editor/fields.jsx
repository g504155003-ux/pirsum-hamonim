import React, { useState } from 'react';
import { ArrowUp, ArrowDown, Trash2, Plus, Upload, Loader2, Eye } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ds';

// Small form building blocks for the business page editor, in the design-system look.

export const inputCls = 'h-11 w-full rounded-[var(--ds-r-sm)] border border-[var(--ds-border-soft)] bg-white px-3 text-[15px] text-[var(--ds-ink)] outline-none focus:border-[var(--ds-blue)] focus:ring-2 focus:ring-[var(--ds-blue)]/15';

export function Field({ label, hint, children, className }) {
  return (
    <label className={cn('flex flex-col gap-1.5', className)}>
      <span className="ds-sm font-bold">{label}</span>
      {children}
      {hint && <span className="ds-xs text-[var(--ds-ink-muted)]">{hint}</span>}
    </label>
  );
}

export function Text({ value, onChange, ...rest }) {
  return <input className={inputCls} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />;
}

export function Area({ value, onChange, rows = 3, ...rest }) {
  return <textarea rows={rows} className={cn(inputCls, 'h-auto py-2')} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />;
}

// Note shown on every section: what the visitor will see when it's empty
export function ShowRule({ children }) {
  // a quiet line under a heading: when / where this is shown (no background, 23.11.2026)
  return <p className="ds-xs flex items-start gap-1.5 text-[var(--ds-ink-muted)]"><Eye className="mt-[3px] h-3.5 w-3.5 shrink-0" />{children}</p>;
}

export function ImageUpload({ value, onChange, label = 'העלאת תמונה', round, portrait }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const pick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setErr('');
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      onChange(file_url);
    } catch {
      setErr('ההעלאה נכשלה, נסו שוב');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };
  return (
    <div className="flex items-center gap-3">
      {value
        ? <img src={value} alt="" className={cn(portrait ? 'h-[113px] w-20' : 'h-20 w-20', 'border border-[var(--ds-border-soft)] object-cover', round ? 'rounded-full' : 'rounded-[var(--ds-r-md)]')} />
        : <div className={cn('flex items-center justify-center', portrait ? 'h-[113px] w-20' : 'h-20 w-20', 'bg-[var(--ds-surface-blue)] text-[var(--ds-ink-muted)]', round ? 'rounded-full' : 'rounded-[var(--ds-r-md)]')}><Upload className="h-5 w-5" /></div>}
      <div className="flex flex-col items-start gap-1">
        <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[var(--ds-r-sm)] bg-[var(--ds-surface-blue)] px-4 text-[13px] font-bold text-[var(--ds-blue)] hover:bg-[#dfe8f3]">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {value ? 'החלפה' : label}
          <input type="file" accept="image/*" className="hidden" onChange={pick} disabled={busy} />
        </label>
        {value && <button type="button" className="ds-xs text-[var(--ds-danger)] hover:underline" onClick={() => onChange('')}>הסרה</button>}
        {err && <span className="ds-xs text-[var(--ds-danger)]">{err}</span>}
      </div>
    </div>
  );
}

// Repeater for {title, text} items with a maximum (audience points, advantages, steps)
export function ItemsEditor({ items, onChange, max, titleLabel = 'כותרת', textLabel = 'טקסט', titlePlaceholder, textPlaceholder, numbered }) {
  const list = items || [];
  const set = (i, k, v) => onChange(list.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const move = (i, d) => {
    const next = [...list];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    onChange(next);
  };
  return (
    <div className="flex flex-col gap-3">
      {list.map((x, i) => (
        <div key={i} className="flex gap-3 rounded-[var(--ds-r-md)] border border-[var(--ds-border-soft)] bg-white p-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--ds-yellow)] text-[14px] font-black">{numbered ? i + 1 : '✓'}</span>
          <div className="grid flex-1 gap-3">
            <Field label={titleLabel}><Text value={x.title} onChange={(v) => set(i, 'title', v)} placeholder={titlePlaceholder} maxLength={80} /></Field>
            <Field label={textLabel}><Area rows={2} value={x.text} onChange={(v) => set(i, 'text', v)} placeholder={textPlaceholder} maxLength={300} /></Field>
          </div>
          <div className="flex shrink-0 flex-col gap-1">
            <button type="button" aria-label="למעלה" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1.5 hover:bg-[var(--ds-surface-blue)] disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
            <button type="button" aria-label="למטה" disabled={i === list.length - 1} onClick={() => move(i, 1)} className="rounded p-1.5 hover:bg-[var(--ds-surface-blue)] disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
            <button type="button" aria-label="מחיקה" onClick={() => onChange(list.filter((_, j) => j !== i))} className="rounded p-1.5 text-[var(--ds-danger)] hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
          </div>
        </div>
      ))}
      {list.length < max
        ? <Button type="button" variant="soft" pill={false} className="self-start" onClick={() => onChange([...list, { title: '', text: '' }])}><Plus className="h-4 w-4" />הוספה ({list.length}/{max})</Button>
        : <p className="ds-xs text-[var(--ds-ink-muted)]">הגעתם למקסימום — {max} פריטים</p>}
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 ds-sm font-semibold">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[var(--ds-blue)]" />
      {label}
    </label>
  );
}
