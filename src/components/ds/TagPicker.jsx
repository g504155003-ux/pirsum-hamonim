import React, { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { Chip } from '@/components/ds';

// Multi-pick chips + a typing line for anything that isn't on the list.
// Typed values become chips like the rest (and are removable); the caller decides whether they join the shared list.
// allLabel: adds a first chip that picks the whole list, and clears it when everything is already picked (typed values stay).
export default function TagPicker({ options, value, onChange, addPlaceholder = 'לא ברשימה? הקלידו והוסיפו', allLabel }) {
  const [text, setText] = useState('');
  const list = value || [];
  const extras = list.filter((v) => !options.includes(v)); // typed values, shown after the list
  const toggle = (v) => onChange(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const allOn = options.length > 0 && options.every((o) => list.includes(o));
  const add = () => {
    const v = text.trim().replace(/\s+/g, ' ');
    if (v && !list.includes(v)) onChange([...list, v]);
    setText('');
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {allLabel && (
          <Chip className="gap-1.5" active={allOn} onClick={() => onChange(allOn ? extras : [...options, ...extras])}>
            {allOn && <Check className="h-3.5 w-3.5" />}{allLabel}
          </Chip>
        )}
        {options.map((o) => (
          <Chip key={o} className="gap-1.5" active={list.includes(o)} onClick={() => toggle(o)}>
            {list.includes(o) && <Check className="h-3.5 w-3.5" />}{o}
          </Chip>
        ))}
        {extras.map((o) => (
          <span key={o} className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--ds-blue)] pe-2 ps-4 text-[13px] font-semibold text-white">
            {o}
            <button type="button" aria-label={`הסרת ${o}`} onClick={() => toggle(o)} className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-white/20"><X className="h-3 w-3" /></button>
          </span>
        ))}
      </div>
      <div className="flex max-w-[420px] items-center gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
          placeholder={addPlaceholder}
          className="h-10 min-w-0 flex-1 rounded-[var(--ds-r-sm)] border border-[var(--ds-border-soft)] bg-white px-3 text-[14px] outline-none placeholder:text-[var(--ds-ink-muted)] focus:border-[var(--ds-blue)]"
        />
        <button type="button" onClick={add} disabled={!text.trim()} className="inline-flex h-10 items-center gap-1 rounded-[var(--ds-r-sm)] bg-[var(--ds-surface-blue)] px-4 text-[13px] font-bold text-[var(--ds-blue)] hover:bg-[#dfe8f3] disabled:opacity-40">
          <Plus className="h-4 w-4" />הוספה
        </button>
      </div>
    </div>
  );
}
