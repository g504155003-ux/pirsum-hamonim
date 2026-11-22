import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check, Search } from "lucide-react";

// A drop-down list with check boxes; an empty selection means "all".
// The list is drawn in a layer of its own above the whole page, so a box around the button cannot cut it,
// and it opens upwards when there is no room below.
export default function MultiPicker({ items, value, onChange, label, allLabel, noun, searchable = false }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState(null);
  const button = useRef(null);
  const panel = useRef(null);

  function measure() {
    const r = button.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.min(300, window.innerWidth - 16);
    const below = window.innerHeight - r.bottom - 8, above = r.top - 8;
    const up = below < 260 && above > below;
    const height = Math.max(160, Math.min(400, up ? above : below));
    const right = Math.max(8, Math.min(window.innerWidth - r.right, window.innerWidth - width - 8));
    setPlace({ right, width, height, top: up ? undefined : r.bottom + 4, bottom: up ? window.innerHeight - r.top + 4 : undefined });
  }
  useLayoutEffect(() => { if (open) measure(); }, [open]);
  useEffect(() => {
    if (!open) return;
    const outside = e => { if (!button.current?.contains(e.target) && !panel.current?.contains(e.target)) setOpen(false); };
    const escape = e => { if (e.key === "Escape") setOpen(false); };
    const scroll = e => { if (!panel.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", outside);
    document.addEventListener("touchstart", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", measure);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("touchstart", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", measure);
    };
  }, [open]);
  useEffect(() => { if (!open) setQuery(""); }, [open]);

  const picked = new Set(value);
  const names = items.filter(i => picked.has(i.value)).map(i => i.label);
  const summary = !names.length ? allLabel : names.length <= 2 ? names.join(", ") : `נבחרו ${names.length} ${noun}`;
  const q = query.trim();
  const shown = q ? items.filter(i => i.label.includes(q)) : items;
  function toggle(id) {
    const next = new Set(picked);
    next.has(id) ? next.delete(id) : next.add(id);
    onChange(items.map(i => i.value).filter(v => next.has(v)));
  }

  return (
    <>
      <button ref={button} type="button" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex min-h-11 max-w-[260px] items-center gap-1.5 rounded-xl border border-[#1F5D61] bg-[#12474B] px-3 text-right text-white">
        <span className="shrink-0 text-xs text-[#9CCFC8]">{label}:</span>
        <span className="min-w-0 truncate font-semibold">{summary}</span>
        <ChevronDown size={16} className={"shrink-0 transition-transform " + (open ? "rotate-180" : "")} />
      </button>
      {open && place && createPortal(
        <div ref={panel} role="group" aria-label={label} dir="rtl"
          style={{ position: "fixed", right: place.right, top: place.top, bottom: place.bottom, width: place.width, maxHeight: place.height, zIndex: 1000 }}
          className="flex flex-col rounded-2xl border border-[#DCE5E3] bg-white p-2 text-slate-800 shadow-2xl">
          {searchable && (
            <div className="relative mb-1">
              <Search size={15} className="absolute right-2.5 top-2.5 text-slate-400" aria-hidden="true" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder={`חיפוש ${noun}`} autoFocus
                className="w-full rounded-lg border border-slate-200 py-2 pr-8 pl-2 text-sm text-slate-800 placeholder:text-slate-400" />
            </div>
          )}
          <button type="button" onClick={() => onChange([])}
            className={"mb-1 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-right text-sm " + (!value.length ? "bg-[#E6F6F3] font-bold text-[#0B6F62]" : "hover:bg-slate-50")}>
            <span className="flex h-4 w-4 items-center justify-center rounded border border-slate-300">{!value.length && <Check size={12} />}</span>
            {allLabel}
          </button>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {shown.map(i => (
              <label key={i.value} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50">
                <input type="checkbox" checked={picked.has(i.value)} onChange={() => toggle(i.value)} className="h-4 w-4 shrink-0 accent-[#0B7F70]" />
                <span className="min-w-0 flex-1 truncate">{i.label}</span>
                {i.hint && <span className="shrink-0 text-[11px] text-slate-400">{i.hint}</span>}
              </label>
            ))}
            {!shown.length && <p className="px-2 py-3 text-sm text-slate-500">לא נמצאו {noun}.</p>}
          </div>
          <button type="button" onClick={() => setOpen(false)}
            className="mt-1 min-h-10 w-full shrink-0 rounded-lg bg-[#0B7F70] py-1.5 text-sm font-bold text-white">סגירה</button>
        </div>,
        document.body)}
    </>
  );
}
