import { useEffect, useState } from "react";
import { Loader2, Trophy, ShoppingBasket, ChevronDown, Apple } from "lucide-react";
import { priceRpc } from "./priceApi";

const money = v => Number(v).toLocaleString("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });
const count = n => Number(n).toLocaleString("he-IL");

// Each comparison is made on the products both chains sell: "mine" and "other" are the same basket in two chains.
// Every chain sharing products is compared; one that sells less than half of the chosen basket is listed in
// the table but does not decide the headline.
function rank(compare, names, size) {
  const enough = Math.max(1, Math.ceil(size / 2));
  return compare
    .filter(c => names[c.chain_id] && Number(c.other) > 0 && Number(c.mine) > 0)
    .map(c => ({ ...c, name: names[c.chain_id], diff: Number(c.other) - Number(c.mine),
      pct: (Number(c.other) - Number(c.mine)) / Number(c.other), weak: Number(c.products) < enough }));
}

function Summary({ title, list, mineName, unit, size }) {
  const of = n => `לפי ${count(n)} מתוך ${count(size)} מוצרים`;
  const [open, setOpen] = useState(false);
  const strong = list.filter(c => !c.weak);
  if (!list.length) return <p className="text-sm text-slate-600">{title}: המוצרים האלה לא נמכרים ברשתות אחרות, ולכן אין למה להשוות.</p>;
  const cheaper = strong.filter(c => c.diff < -0.005).sort((a, b) => a.pct - b.pct);   // chains whose basket is cheaper
  const pct = v => { const p = Math.abs(v) * 100; return p < 1 ? p.toFixed(1) : Math.round(p); };
  let headline;
  if (!strong.length) {
    headline = <p className="text-sm text-slate-700">אף רשת אחרת לא מוכרת לפחות מחצית מהמוצרים האלה — ראו את ההשוואה לכל רשת בטבלה.</p>;
  } else if (!cheaper.length) {
    const next = [...strong].sort((a, b) => a.pct - b.pct)[0];
    headline = (
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] leading-relaxed text-[#14532d]">
        <Trophy className="h-5 w-5 shrink-0 text-amber-500" aria-hidden="true" />
        <strong className="text-[17px] font-black">{mineName}: זהו הסל הזול ביותר{unit}</strong>
        <span>
          זול ב־<strong className="font-black">{money(next.diff)}</strong>{" "}
          <strong className="rounded-full bg-[#196b34] px-2 py-0.5 text-[13px] font-extrabold text-white">{pct(next.pct)}%</strong>{" "}
          מהרשת הבאה אחריו, <strong>{next.name}</strong>
          <span className="text-[12px] text-slate-500"> ({of(next.products)})</span>
        </span>
      </p>
    );
  } else {
    const best = cheaper[0];
    headline = (
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] leading-relaxed text-slate-800">
        <ShoppingBasket className="h-5 w-5 shrink-0 text-[#0f766e]" aria-hidden="true" />
        <span>
          הסל הזול ביותר{unit} הוא ב<strong className="font-black">{best.name}</strong>: זול ב־<strong className="font-black">{money(-best.diff)}</strong>{" "}
          <strong className="rounded-full bg-[#196b34] px-2 py-0.5 text-[13px] font-extrabold text-white">{pct(best.pct)}%</strong>{" "}
          מאותו סל ב{mineName}
          <span className="text-[12px] text-slate-500"> ({of(best.products)})</span>
        </span>
        {cheaper.length > 1 && <span className="text-[13px] text-slate-600">· עוד {cheaper.length - 1} רשתות זולות מ{mineName}</span>}
      </p>
    );
  }
  const all = [...list].sort((a, b) => a.pct - b.pct);
  return (
    <div>
      {headline}
      <button type="button" onClick={() => setOpen(!open)} className="mt-1 inline-flex items-center gap-1 text-[13px] font-semibold text-[#0f766e] underline">
        {open ? "הסתרת ההשוואה המלאה" : `השוואה לכל ${all.length} הרשתות`}
        <ChevronDown className={"h-4 w-4 transition-transform " + (open ? "rotate-180" : "")} aria-hidden="true" />
      </button>
      {open && (
        <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-[13px]">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-2 text-right">רשת</th>
                <th className="p-2 text-right">מוצרים משותפים</th>
                <th className="p-2 text-right">הסל ב{mineName}</th>
                <th className="p-2 text-right">אותו סל ברשת</th>
                <th className="p-2 text-right">הפרש</th>
              </tr>
            </thead>
            <tbody>
              {all.map(c => (
                <tr key={c.chain_id} className="border-t border-slate-100">
                  <td className="p-2 font-semibold">{c.name}</td>
                  <td className="p-2">{count(c.products)} מתוך {count(size)}{c.weak && <span className="block text-[11px] text-amber-700">מעט מוצרים משותפים</span>}</td>
                  <td className="p-2">{money(c.mine)}</td>
                  <td className="p-2">{money(c.other)}</td>
                  <td className={"p-2 font-bold " + (c.diff >= 0 ? "text-[#196b34]" : "text-red-700")}>
                    {c.diff >= 0 ? `${mineName} זולה ב־${pct(c.pct)}%` : `${c.name} זולה ב־${pct(c.pct)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// "If you bought everything here": the chosen chain's basket (in the chosen category) against every other chain.
export default function BasketCompare({ chainKey, chains, category, subcategory }) {
  const [data, setData] = useState(null);
  const [state, setState] = useState("loading");
  useEffect(() => {
    const c = new AbortController();
    setState("loading"); setData(null);
    priceRpc("price_v2_basket", { p_chain: chainKey, p_category: category || "", p_subcategory: subcategory || "" }, c.signal)
      .then(r => { setData(r); setState("ready"); })
      .catch(e => { if (e.name !== "AbortError") setState("error"); });
    return () => c.abort();
  }, [chainKey, category, subcategory]);

  const names = Object.fromEntries(chains.map(c => [c.chain_id, c.name]));
  const mineName = names[chainKey] || "הרשת שנבחרה";
  if (state === "loading") return <p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />מחשב את סל {mineName}…</p>;
  if (state === "error" || !data) return <p className="text-sm text-slate-500">לא הצלחנו לחשב את השוואת הסל של {mineName} כרגע.</p>;
  const items = rank(data.items?.compare || [], names, data.items?.count || 0);
  const produce = rank(data.produce?.compare || [], names, data.produce?.count || 0);
  return (
    <div className="space-y-3">
      <Summary title={mineName} list={items} mineName={mineName} unit="" size={data.items?.count || 0} />
      {(data.produce?.count > 0) && (
        <div className="border-t border-teal-100 pt-2">
          <p className="mb-1 flex items-center gap-1.5 text-[13px] font-bold text-slate-700"><Apple className="h-4 w-4 text-red-500" aria-hidden="true" />פירות וירקות, בחישוב נפרד (לפי ק"ג או ליחידה):</p>
          <Summary title="פירות וירקות" list={produce} mineName={mineName} unit=" בפירות וירקות" size={data.produce?.count || 0} />
        </div>
      )}
    </div>
  );
}
