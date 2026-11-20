import { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";

// A drop-down list of chains with check boxes. An empty selection means "all chains".
export default function ChainPicker({ chains, value, onChange, label, allLabel = "כל הרשתות" }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = e => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const escape = e => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", escape); };
  }, [open]);

  const picked = new Set(value);
  const names = chains.filter(c => picked.has(c.chain_id)).map(c => c.name);
  const summary = !names.length ? allLabel : names.length <= 2 ? names.join(", ") : `נבחרו ${names.length} רשתות`;
  function toggle(id) {
    const next = new Set(picked);
    next.has(id) ? next.delete(id) : next.add(id);
    onChange(chains.map(c => c.chain_id).filter(c => next.has(c)));
  }

  return (
    <div ref={box} className="relative">
      <button type="button" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex min-h-11 max-w-[260px] items-center gap-1.5 rounded-xl border border-[#1F5D61] bg-[#12474B] px-3 text-right text-white">
        <span className="shrink-0 text-xs text-[#9CCFC8]">{label}:</span>
        <span className="min-w-0 truncate font-semibold">{summary}</span>
        <ChevronDown size={16} className={"shrink-0 transition-transform " + (open ? "rotate-180" : "")} />
      </button>
      {open && (
        <div role="group" aria-label={label}
          className="absolute right-0 z-30 mt-1 max-h-80 w-[min(18rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-[#DCE5E3] bg-white p-2 text-slate-800 shadow-xl">
          <button type="button" onClick={() => onChange([])}
            className={"mb-1 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-right text-sm " + (!value.length ? "bg-[#E6F6F3] font-bold text-[#0B6F62]" : "hover:bg-slate-50")}>
            <span className="flex h-4 w-4 items-center justify-center rounded border border-slate-300">{!value.length && <Check size={12} />}</span>
            {allLabel}
          </button>
          {chains.map(c => (
            <label key={c.chain_id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50">
              <input type="checkbox" checked={picked.has(c.chain_id)} onChange={() => toggle(c.chain_id)} className="h-4 w-4 accent-[#0B7F70]" />
              <span className="min-w-0 flex-1 truncate">{c.name}</span>
              {c.stores != null && <span className="text-[11px] text-slate-400">{c.stores} סניפים</span>}
            </label>
          ))}
          <button type="button" onClick={() => setOpen(false)}
            className="mt-1 min-h-10 w-full rounded-lg bg-[#0B7F70] py-1.5 text-sm font-bold text-white">סגירה</button>
        </div>
      )}
    </div>
  );
}
