import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Loader2, Plus, Check, Award } from "lucide-react";
import { priceRpc } from "./priceApi";

const money = v => `${Number(v).toFixed(2)} ₪`;

function size(qty, unit) {
  if (!(qty > 0)) return "";
  if (unit === "l") return qty < 1 ? `${Math.round(qty * 1000)} מ״ל` : `${+qty.toFixed(2)} ליטר`;
  if (unit === "kg") return qty < 1 ? `${Math.round(qty * 1000)} גרם` : `${+qty.toFixed(2)} ק״ג`;
  return "";
}
const perUnit = unit => (unit === "l" ? "לליטר" : "לק״ג");

// A window over the page with products like the chosen one: the same product by other makers and sizes,
// and alternatives of the same kind. Sorted by the price per litre or kilo, so different sizes compare fairly.
export default function SimilarDialog({ product, counts, cart, onAdd, onOpen, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState(counts && counts.same === 0 && counts.alt > 0 ? "alt" : "same");

  useEffect(() => {
    const c = new AbortController();
    priceRpc("price_v2_similar", { p_product_id: product.product_id, p_limit: 60 }, c.signal)
      .then(setData).catch(e => { if (e.name !== "AbortError") setError(true); });
    return () => c.abort();
  }, [product.product_id]);

  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const esc = e => { if (e.key === "Escape") close.current(); };
    document.addEventListener("keydown", esc);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = overflow; };
  }, []);

  const list = data?.[tab] || [];
  const bestId = list.find(i => i.unit_price != null)?.product_id;
  const tabs = [["same", "אותו מוצר, יצרנים וגדלים אחרים"], ["alt", "חלופות"]];

  return createPortal(
    <div dir="rtl" className="fixed inset-0 z-[1100] flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label="מוצרים דומים"
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-500">מוצרים דומים ל־</p>
            <h2 className="truncate text-lg font-black text-[#0E2A2F]">{product.product_name}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="סגירה" className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        <div className="flex gap-2 border-b border-slate-100 px-4 py-2" role="tablist">
          {tabs.map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
              className={"min-h-10 flex-1 rounded-xl px-3 text-sm font-bold " + (tab === key ? "bg-[#0B7F70] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}>
              {label}{data ? ` (${data[key].length})` : counts ? ` (${counts[key]})` : ""}
            </button>
          ))}
        </div>

        <div className="min-h-[200px] flex-1 overflow-y-auto">
          {!data && !error && <div className="flex items-center justify-center gap-2 p-10 text-slate-500"><Loader2 className="animate-spin" /> טוען מוצרים דומים...</div>}
          {error && <p className="p-10 text-center text-slate-500">לא הצלחנו לטעון כרגע. נסו שוב בעוד רגע.</p>}
          {data && !list.length && <p className="p-10 text-center text-slate-500">לא נמצאו מוצרים {tab === "same" ? "זהים" : "חלופיים"}.</p>}
          {data && !!list.length && (
            <>
              <p className="px-5 pt-3 text-xs text-slate-500">ממוין לפי המחיר {list.some(i => i.pack_unit === "kg") && !list.some(i => i.pack_unit === "l") ? "לק״ג" : "לליטר / לק״ג"}, מהמשתלם ליקר. המחיר הוא הזול ביותר בכל הרשתות, כולל מבצעים פתוחים לכולם.</p>
              <ul className="divide-y divide-slate-100">
                {list.map(item => {
                  const inCart = cart.includes(item.barcode);
                  return (
                    <li key={item.product_id} className={"flex items-center gap-3 px-5 py-3 " + (item.product_id === bestId ? "bg-[#F0FBF7]" : "")}>
                      <button type="button" onClick={() => onOpen(item)} className="min-w-0 flex-1 text-right">
                        {item.product_id === bestId && (
                          <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-[#0B7F70] px-2 py-0.5 text-[11px] font-bold text-white"><Award className="h-3 w-3" /> הכי משתלם</span>
                        )}
                        <span className="block font-semibold leading-tight text-slate-800 hover:underline">{item.product_name}</span>
                        <span className="mt-0.5 block text-xs text-slate-500">
                          {[item.manufacturer, size(item.pack_qty, item.pack_unit)].filter(Boolean).join(" · ")}
                        </span>
                      </button>
                      <div className="shrink-0 text-left">
                        <div className="font-black text-slate-800">{money(item.min_price)}</div>
                        {item.chain_name && <div className="text-[11px] text-slate-500">ב{item.chain_name}</div>}
                        {item.unit_price != null && <div className="text-[11px] font-bold text-[#0B6F62]">{money(item.unit_price)} {perUnit(item.pack_unit)}</div>}
                      </div>
                      <button type="button" disabled={inCart} onClick={() => onAdd(item)} aria-label={inCart ? "נוסף לרשימה" : "הוספה לרשימה"}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B7F70] text-white hover:bg-[#096B5F] disabled:bg-[#E3F7EA] disabled:text-[#286642]">
                        {inCart ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
        <p className="border-t border-slate-100 px-5 py-2 text-[11px] text-slate-400">ההתאמה נעשית אוטומטית לפי שם המוצר, וייתכנו מוצרים לא מדויקים ברשימה.</p>
      </div>
    </div>,
    document.body);
}
