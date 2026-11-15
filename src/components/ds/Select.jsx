import React, { useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Command, CommandInput, CommandList, CommandEmpty, CommandItem } from '@/components/ui/command';
import { cn } from '@/lib/utils';

// Dropdown in the מ'חדש look (replaces the browser's native <select>).
// options: array of strings or {value, label}. A filter box appears when the list is long.
// creatable: when the typed text isn't on the list, offer to use it as is.
// multiple: value is an array; picking toggles an option and keeps the list open; the trigger shows the placeholder (+ count).
export default function Select({ value, onChange, options, placeholder = 'הכול', allLabel, searchPlaceholder = 'חיפוש…', multiple = false, creatable = false, className, triggerClassName }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const items = (options || []).map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
  const chosen = multiple ? (value || []) : [];
  const current = multiple ? null : items.find((o) => o.value === value);
  const isSelected = (v) => (multiple ? chosen.includes(v) : v === value);
  const pick = (v) => {
    setSearch('');
    if (multiple) { onChange(chosen.includes(v) ? chosen.filter((x) => x !== v) : [...chosen, v]); return; }
    onChange(v);
    setOpen(false);
  };
  const searchable = items.length > 8 || creatable;
  const typed = search.trim().replace(/\s+/g, ' ');
  const canCreate = creatable && typed && !items.some((o) => o.label === typed);

  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (!o) setSearch(''); }}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-expanded={open}
          className={cn('flex h-11 w-full min-w-0 items-center justify-between gap-2 text-start text-[16px] font-bold text-[var(--ds-ink)] outline-none', triggerClassName)}
        >
          <span className="truncate">{multiple ? (chosen.length ? `${placeholder} · ${chosen.length}` : placeholder) : current ? current.label : (allLabel || placeholder)}</span>
          <ChevronDown className={cn('h-4 w-4 shrink-0 text-[var(--ds-blue)] transition-transform', open && 'rotate-180')} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={10}
        dir="rtl"
        className={cn('ds-root w-[260px] overflow-hidden rounded-[var(--ds-r-md)] border border-[var(--ds-border-soft)] bg-white p-0 shadow-[var(--ds-shadow-raised)]', className)}
      >
        <Command dir="rtl" className="bg-white">
          {searchable && (
            <div className="border-b border-[var(--ds-border-soft)] p-2">
              <div className="flex items-center gap-2 rounded-[var(--ds-r-sm)] bg-[var(--ds-surface-blue)] px-3 [&_[cmdk-input-wrapper]]:w-full [&_[cmdk-input-wrapper]]:border-0 [&_[cmdk-input-wrapper]]:px-0 [&_[cmdk-input-wrapper]_svg]:hidden">
                <Search className="h-4 w-4 shrink-0 text-[var(--ds-ink-muted)]" />
                <CommandInput value={search} onValueChange={setSearch} placeholder={searchPlaceholder} className="h-10 border-0 bg-transparent p-0 text-[14px] placeholder:text-[var(--ds-ink-muted)]" />
              </div>
            </div>
          )}
          <CommandList className="max-h-[300px] overflow-y-auto p-1.5 [scrollbar-width:thin]">
            {!canCreate && <CommandEmpty className="py-6 text-center text-[14px] text-[var(--ds-ink-muted)]">לא נמצאו תוצאות</CommandEmpty>}
            {canCreate && <Option label={`הוספת "${typed}"`} value={typed} selected={false} onSelect={() => pick(typed)} />}
            {allLabel && !multiple && (
              <Option label={allLabel} selected={!value} onSelect={() => pick('')} />
            )}
            {multiple && chosen.length > 0 && (
              <Option label="ניקוי הבחירה" selected={false} onSelect={() => onChange([])} />
            )}
            {items.map((o) => (
              <Option key={o.value} label={o.label} selected={isSelected(o.value)} onSelect={() => pick(o.value)} />
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function Option({ label, value, selected, onSelect }) {
  return (
    <CommandItem
      value={value || label}
      onSelect={onSelect}
      className={cn(
        'flex cursor-pointer items-center justify-between gap-2 rounded-[var(--ds-r-sm)] px-3 py-2 text-[15px] font-semibold text-[var(--ds-ink)]',
        'data-[selected=true]:bg-[var(--ds-surface-blue)] data-[selected=true]:text-[var(--ds-blue)] aria-selected:bg-[var(--ds-surface-blue)] aria-selected:text-[var(--ds-blue)]',
        selected && 'bg-[var(--ds-yellow-tint)] font-bold text-[var(--ds-blue)]'
      )}
    >
      <span className="truncate">{label}</span>
      {selected && <Check className="h-4 w-4 shrink-0 text-[var(--ds-blue)]" />}
    </CommandItem>
  );
}
