import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LayoutGrid, Loader2, Search } from "lucide-react";
import { priceRpc } from "./priceApi";
import { money } from "./ProductCard";
import { VoiceButton, ScanButton } from "./SearchTools";

const MIN_CHARS = 3;

// Search box with a drop-down of matching products once three characters are typed.
// Picking a row shows that one product; Enter (or the last row) runs the ordinary search.
// The list is drawn in a layer of its own above the whole page, so a box around the search field cannot cut it.
export default function ProductSuggest({ value, onChange, onPick, onSearch }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef(null);
  const list = useRef(null);
  const [place, setPlace] = useState(null);
  const skip = useRef(false);            // do not reopen the list for the text we just filled in
  const text = value.trim();

  useEffect(() => {
    if (skip.current) { skip.current = false; return; }
    if (text.length < MIN_CHARS) { setItems([]); setOpen(false); setLoading(false); return; }
    const c = new AbortController();
    setLoading(true);
    const timer = setTimeout(() => {
      priceRpc("price_v2_suggest", { p_query: text, p_limit: 20 }, c.signal)
        .then(r => { setItems(r.suggestions || []); setOpen(true); setActive(-1); setLoading(false); })
        .catch(e => { if (e.name !== "AbortError") { setItems([]); setLoading(false); } });
    }, 250);
    return () => { clearTimeout(timer); c.abort(); };
  }, [text]);

  useEffect(() => {
    const close = e => { if (!box.current?.contains(e.target) && !list.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("touchstart", close); };
  }, []);

  // Place the list under the search field (or above it when there is no room below) and follow it on scroll.
  function measure() {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 8, above = r.top - 8;
    const up = below < 220 && above > below;
    setPlace({ right: window.innerWidth - r.right, width: r.width, height: Math.max(140, Math.min(360, up ? above : below)),
      top: up ? undefined : r.bottom + 6, bottom: up ? window.innerHeight - r.top + 6 : undefined });
  }
  useLayoutEffect(() => { if (open) measure(); }, [open, items.length]);
  useEffect(() => {
    if (!open) return;
    const follow = e => { if (!list.current?.contains(e.target)) measure(); };
    window.addEventListener("scroll", follow, true);
    window.addEventListener("resize", measure);
    return () => { window.removeEventListener("scroll", follow, true); window.removeEventListener("resize", measure); };
  }, [open]);

  function pick(item) {
    skip.current = (item.product_name || "").trim() !== text;
    setOpen(false);
    onPick(item);
  }
  function submit() {
    if (text.length < 2) return;
    setOpen(false);
    onSearch(text);
  }
  function onKeyDown(e) {
    if (e.key === "Escape") { setOpen(false); return; }
    if (!open) return;
    // row 0 is "show all results", rows 1..n are the products
    const last = items.length;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive(a => (a >= last ? 0 : a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(a => (a <= 0 ? last : a - 1)); }
    else if (e.key === "Enter" && active >= 1 && active <= items.length) { e.preventDefault(); pick(items[active - 1]); }
  }
  const rowClass = index => "w-full text-right px-3 py-2 flex justify-between items-baseline gap-3 "
    + (index === active ? "bg-[#E6F6F3]" : "hover:bg-slate-50");

  return (
    <div ref={box} className="relative mt-5">
      <form className="flex gap-2.5" onSubmit={e => { e.preventDefault(); submit(); }}>
        <div className="relative min-w-0 flex-1">
        <input aria-label="חיפוש מוצר" value={value} onChange={e => onChange(e.target.value)}
          onFocus={() => { if (items.length && text.length >= MIN_CHARS) setOpen(true); }} onKeyDown={onKeyDown}
          role="combobox" aria-expanded={open} aria-controls="product-suggestions" aria-autocomplete="list" autoComplete="off"
          placeholder="שם מוצר או ברקוד" className="min-h-[56px] w-full rounded-2xl bg-white pr-5 pl-[92px] text-base text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#2DD4BF] sm:text-lg" minLength={2} />
          <div className="absolute left-1.5 top-1/2 flex -translate-y-1/2 items-center">
            <VoiceButton onText={text => onChange(text)} onDone={text => { setOpen(false); onSearch(text); }} />
            <ScanButton onCode={code => { skip.current = true; onChange(code); setOpen(false); onSearch(code); }} />
          </div>
        </div>
        <button aria-label="חיפוש" disabled={text.length < 2} className="flex min-h-[56px] min-w-[56px] items-center justify-center rounded-2xl bg-[#FF7A1A] px-5 text-[#1B0F05] hover:bg-[#FF8D3A] disabled:opacity-60">
          {loading ? <Loader2 className="animate-spin" /> : <Search />}
        </button>
      </form>
      {open && place && createPortal(
        <ul id="product-suggestions" role="listbox" ref={list} dir="rtl"
          style={{ position: "fixed", right: place.right, width: place.width, top: place.top, bottom: place.bottom, maxHeight: place.height, zIndex: 1000 }}
          className="overflow-y-auto rounded-2xl bg-white text-slate-800 shadow-2xl border border-[#DCE5E3] divide-y divide-slate-100">
          {items.length === 0 && <li className="px-3 py-3 text-sm text-slate-500">לא נמצאו מוצרים שמתאימים ל"{text}"</li>}
          {items.length > 0 && (
            <li role="option" aria-selected={active === 0} className="sticky top-0 z-10 bg-white p-2">
              <button type="button" onMouseEnter={() => setActive(0)} onClick={submit}
                className={"flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold text-white "
                  + (active === 0 ? "bg-[#095F54]" : "bg-[#0B7F70] hover:bg-[#095F54]")}>
                <LayoutGrid size={16} aria-hidden="true" />
                הצג את כל {items.length >= 20 ? "" : `${items.length} `}התוצאות עבור "{text}" ככרטיסיות
              </button>
            </li>
          )}
          {items.map((item, i) => { const index = i + 1; return (
            <li key={item.product_id} role="option" aria-selected={index === active}>
              <button type="button" className={rowClass(index)} onMouseEnter={() => setActive(index)} onClick={() => pick(item)}>
                <span>
                  <span className="font-semibold">{item.product_name}</span>
                  {item.manufacturer && !/^-+$/.test(item.manufacturer) && <span className="block text-xs text-slate-500">{item.manufacturer}</span>}
                </span>
                {item.min_price != null && <span className="shrink-0 text-sm text-slate-600">מ־{money(item.min_price)}</span>}
              </button>
            </li>
          ); })}
        </ul>,
        document.body)}
    </div>
  );
}
