import { useState, useEffect, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { priceRpc } from "@/components/pricecomparison/priceApi";
import MultiPicker from "@/components/pricecomparison/MultiPicker";
import { ShoppingCart, Trash2, Plus, Minus, Calculator, Store, LogIn, ArrowRight, Trophy, Loader2, AlertCircle, MapPin, Split, Download } from "lucide-react";
import { downloadShoppingPdf } from "@/components/pricecomparison/shoppingPdf";
import PriceDisclaimer, { PRICE_DISCLAIMER } from "@/components/pricecomparison/PriceDisclaimer";
import { FeedbackBanner, FeedbackHost } from "@/components/pricecomparison/Feedback";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const STORAGE_KEY = "groceryShoppingList";

export function getShoppingList() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
}

export function addToShoppingList(item) {
  const list = getShoppingList();
  if (!list.find(i => i.barcode === item.barcode)) {
    list.push({ ...item, qty: 1 });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }
}

export function getShoppingListCount() {
  return getShoppingList().length;
}

const money = v => `${Number(v).toFixed(2)} ₪`;

function better(a, b) {
  return !b || a.covered > b.covered || (a.covered === b.covered && a.total < b.total - 0.001);
}

// The cheapest way to buy the list in 2 or 3 places: every product is bought where it is cheapest among the chosen places.
// "sameCity" keeps the places of one split in one city (online shops are then left out).
function findSplits(rows, sameCity) {
  const pool = rows.filter(r => !sameCity || (r.store && !r.store.online));
  const groups = {};
  pool.forEach(r => { const g = sameCity ? r.store.city || "" : "all"; (groups[g] ||= []).push(r); });
  const best = { 2: null, 3: null };
  Object.values(groups).forEach(group => {
    const list = group.slice().sort((a, b) => a.missing - b.missing || a.total - b.total).slice(0, 40);
    const n = list.length, m = list[0]?.lines.length || 0;
    const evaluate = combo => {
      if (new Set(combo.map(i => list[i].chain_id)).size !== combo.length) return;
      const parts = combo.map(i => ({ row: list[i], lines: [], total: 0 }));
      let covered = 0, total = 0;
      for (let j = 0; j < m; j++) {
        let pick = -1;
        combo.forEach((i, p) => {
          const s = list[i].lines[j].sum;
          if (s != null && (pick < 0 || s < parts[pick].row.lines[j].sum)) pick = p;
        });
        if (pick < 0) continue;
        const line = parts[pick].row.lines[j];
        parts[pick].lines.push(line); parts[pick].total += line.sum; covered++; total += line.sum;
      }
      if (parts.some(p => p.lines.length === 0)) return;
      const result = { covered, total, parts };
      if (better(result, best[combo.length])) best[combo.length] = result;
    };
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
      evaluate([a, b]);
      for (let c = b + 1; c < n; c++) evaluate([a, b, c]);
    }
  });
  return best;
}

const placeText = store => !store ? "" : store.online ? `קנייה באתר${store.address ? ` · ${store.address}` : ""}`
  : [`סניף ${store.name}`, store.city, store.address].filter(Boolean).join(" · ");
const pdfLines = lines => lines.filter(l => l.price != null)
  .map(l => ({ name: l.item.product_name, qty: l.item.qty || 1, barcode: l.item.barcode, price: l.price, sum: l.sum }));
const safeName = s => String(s).replace(/[\\/:*?"<>|]+/g, " ").trim();

function pdfForRow(row, notFound) {
  return downloadShoppingPdf({
    fileName: `רשימת קניות - ${safeName(row.chain_name)}.pdf`,
    footer: PRICE_DISCLAIMER,
    heading: `רשימת קניות – ${row.chain_name}`,
    note: notFound.length ? `מוצרים שאין להם מחיר עדכני: ${notFound.map(i => i.product_name).join(" · ")}` : "",
    grandTotal: row.total,
    groups: [{ title: row.chain_name, place: placeText(row.store), lines: pdfLines(row.lines), total: row.total,
      missing: row.lines.filter(l => l.price == null).map(l => l.item.product_name) }]
  });
}

function pdfForSplit(split, allLines, notFound, kind) {
  const bought = new Set(split.parts.flatMap(p => p.lines.map(l => l.item.barcode)));
  const left = [...allLines.filter(l => !bought.has(l.item.barcode)).map(l => l.item.product_name), ...notFound.map(i => i.product_name)];
  return downloadShoppingPdf({
    fileName: `רשימת קניות - פיצול ל-${split.parts.length} ${kind}.pdf`,
    footer: PRICE_DISCLAIMER,
    heading: `רשימת קניות – פיצול ל־${split.parts.length} ${kind}`,
    note: left.length ? `מוצרים שלא נמצאו במקומות האלה: ${left.join(" · ")}` : "",
    grandTotal: split.total,
    groups: split.parts.map(p => ({ title: p.row.chain_name, place: placeText(p.row.store), lines: pdfLines(p.lines), total: p.total }))
  });
}

function PdfButton({ onClick }) {
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={busy}
      onClick={async e => { e.stopPropagation(); setBusy(true); try { await onClick(); } catch { alert("לא הצלחנו ליצור את הקובץ. נסו שוב."); } setBusy(false); }}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60">
      {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />} PDF
    </button>
  );
}

// One row per chain: the place with the most products from the list, then the cheapest.
function perChain(rows) {
  const byChain = {};
  rows.forEach(r => {
    const cur = byChain[r.chain_id];
    if (!cur || r.missing < cur.missing || (r.missing === cur.missing && r.total < cur.total)) byChain[r.chain_id] = r;
  });
  return Object.values(byChain);
}

export default function ShoppingList() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [items, setItems] = useState([]);
  const [cities, setCities] = useState([]);
  const [allCities, setAllCities] = useState([]);
  const [calculating, setCalculating] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [splitScope, setSplitScope] = useState("city");

  useEffect(() => {
    base44.auth.me()
      .then(u => { setUser(u); setAuthChecked(true); })
      .catch(() => { setAuthChecked(true); });
    setItems(getShoppingList());
    priceRpc("price_v2_coverage", {}).then(r => setAllCities(r.cities || [])).catch(() => {});
  }, []);

  const saveList = (newItems) => {
    setItems(newItems);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newItems));
    setResults(null);
  };

  const updateQty = (barcode, delta) => {
    saveList(items.map(i => i.barcode === barcode ? { ...i, qty: Math.max(1, (i.qty || 1) + delta) } : i));
  };

  const removeItem = (barcode) => saveList(items.filter(i => i.barcode !== barcode));

  const handleCalculate = async () => {
    if (items.length === 0) return;
    setCalculating(true);
    setError(null);
    setResults(null);
    try {
      const data = await priceRpc("price_v2_shopping_list", {
        p_items: items.map(i => ({ key: i.barcode, barcode: i.barcode, product_id: i.product_id ?? null })),
        p_city: cities.join("|")
      });
      const resolved = data.resolved || {};
      const card = item => resolved[item.barcode];
      const found = items.filter(card);
      // The totals include the quantities on the list.
      const rows = (data.results || []).map(r => {
        const lines = found.map(item => {
          const price = r.items?.[String(card(item))];
          return { item, price: price ?? null, sum: price != null ? price * (item.qty || 1) : null };
        });
        return { ...r, lines, missing: lines.filter(l => l.price == null).length, total: lines.reduce((s, l) => s + (l.sum || 0), 0) };
      });
      const chains = perChain(rows);
      const full = chains.filter(r => r.missing === 0).sort((a, b) => a.total - b.total);
      const partial = chains.filter(r => r.missing > 0).sort((a, b) => a.missing - b.missing || a.total - b.total);
      setResults({ mode: data.mode, rows, found: found.length, full, partial, notFound: items.filter(i => !card(i)), cityNames: cities });
    } catch {
      setError("לא הצלחנו לחשב כרגע. נסו שוב בעוד רגע.");
    }
    setCalculating(false);
  };

  if (!authChecked) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-red-500" />
      </div>
    );
  }

  if (!user) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-6 p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-10 text-center max-w-sm w-full">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShoppingCart className="w-8 h-8 text-red-400" />
          </div>
          <h2 className="text-xl font-black text-slate-800 mb-2">רשימת קניות חכמה</h2>
          <p className="text-slate-500 mb-6">כדי לשמור רשימת קניות ולמצוא את הסניף הזול ביותר, יש להתחבר קודם.</p>
          <Button
            onClick={() => base44.auth.redirectToLogin(window.location.href)}
            className="w-full ds-btn-clouds bg-[#11457a] text-white font-bold"
          >
            <LogIn className="w-4 h-4 ml-2" />
            התחברות
          </Button>
        </div>
      </div>
    );
  }

  const full = results?.full || [];
  const savings = full.length > 1 ? full[full.length - 1].total - full[0].total : null;

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-[#11457a] text-white">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-1">
            <Link to="/PriceComparison" className="text-white/70 hover:text-white transition-colors">
              <ArrowRight className="w-5 h-5" />
            </Link>
            <ShoppingCart className="w-6 h-6" />
            <h1 className="text-xl font-black">רשימת קניות</h1>
          </div>
          <p className="text-white/75 text-sm mr-11">מצא את הרשת והסניף הזולים ביותר עבור כל הפריטים</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        <FeedbackBanner />
        <FeedbackHost page="רשימת קניות" getContext={() => [
          `${items.length} מוצרים ברשימה`,
          cities.length && `ערים: ${cities.join(", ")}`,
          items.length && `מוצרים: ${items.slice(0, 10).map(i => i.product_name).join(", ")}`
        ].filter(Boolean).join(" · ")} />
        {items.length === 0 && (
          <div className="text-center py-16">
            <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-600 mb-1">הרשימה ריקה</h3>
            <p className="text-slate-400 mb-4">חפש מוצרים בדף השוואת המחירים והוסף אותם לרשימה</p>
            <Link to="/PriceComparison">
              <Button className="ds-btn-clouds bg-[#11457a] text-white">
                עבור לחיפוש מחירים
              </Button>
            </Link>
          </div>
        )}

        {items.length > 0 && (
          <>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-50 flex items-center justify-between">
                <h2 className="font-bold text-slate-800">{items.length} מוצרים ברשימה</h2>
                <button onClick={() => saveList([])} className="text-xs text-red-400 hover:text-red-600 transition-colors">
                  נקה הכל
                </button>
              </div>
              <div className="divide-y divide-slate-50">
                {items.map(item => (
                  <div key={item.barcode} className="px-4 py-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-800 text-sm leading-tight">{item.product_name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">ברקוד: {item.barcode}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => updateQty(item.barcode, -1)}
                        className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors">
                        <Minus className="w-3 h-3 text-slate-600" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold text-slate-800">{item.qty || 1}</span>
                      <button onClick={() => updateQty(item.barcode, 1)}
                        className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors">
                        <Plus className="w-3 h-3 text-slate-600" />
                      </button>
                    </div>
                    <button onClick={() => removeItem(item.barcode)} className="text-slate-300 hover:text-red-400 transition-colors shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <MapPin className="w-4 h-4 text-[#11457a]" /> איפה לחפש?
              </div>
              {allCities.length > 0 && (
                <MultiPicker label="ערים" allLabel="כל הארץ (לפי רשת)" noun="ערים" searchable value={cities}
                  items={allCities.map(c => ({ value: c.city, label: c.city, hint: `${c.stores} סניפים` }))}
                  onChange={v => { setCities(v); setResults(null); }} />
              )}
              <p className="text-xs text-slate-500">
                {cities.length
                  ? "יוצג הסניף הזול ביותר של כל רשת בערים שנבחרו (וגם אתרי קנייה אונליין). המחירים הם מחירי מדף, בלי מבצעים."
                  : "בלי בחירת עיר, החישוב הוא לפי רשת: המחיר הזול ביותר ברשת, כולל מבצעים שפתוחים לכולם."}
              </p>
            </div>

            <Button onClick={handleCalculate} disabled={calculating}
              className="w-full h-12 ds-btn-clouds bg-[#11457a] hover:bg-[#0d3866] text-white font-black text-base rounded-xl">
              {calculating
                ? <><Loader2 className="w-5 h-5 animate-spin ml-2" /> מחשב...</>
                : <><Calculator className="w-5 h-5 ml-2" /> {cities.length ? "מצא את הסניף הכי זול לסל המלא" : "מצא את הרשת הכי זולה לסל המלא"}</>}
            </Button>

            <PriceDisclaimer />

            {error && (
              <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-[#11457a] p-4 rounded-xl">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {results && (
              <div className="space-y-3">
                {results.notFound.length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-4 py-3 text-sm">
                    לא מצאנו מחירים עדכניים עבור: {results.notFound.map(i => i.product_name).join(", ")}.
                    {" "}אפשר להסיר אותם ולהוסיף אותם מחדש מדף השוואת המחירים.
                  </div>
                )}

                {full.length === 0 && results.partial.length === 0 && (
                  <div className="text-center py-6 text-slate-500">
                    {results.cityNames.length ? "אין מחירים למוצרים האלה בסניפים בערים שנבחרו." : "אין כרגע מחירים למוצרים האלה."}
                  </div>
                )}

                {full.length === 0 && results.partial.length > 0 && (
                  <div className="text-center py-2 text-slate-500 text-sm">אין רשת שמוכרת את כל המוצרים ברשימה. אלה הרשתות שמוכרות את רובם:</div>
                )}

                {results.mode === "store" && results.found >= 2 && (
                  <div className="bg-white rounded-xl border border-slate-100 p-3 space-y-1.5">
                    <p className="text-sm font-bold text-slate-700">איך לפצל את הקנייה?</p>
                    {[["city", "רק בין סניפים באותה עיר"], ["all", "בין כל הסניפים בערים שבחרתי, כולל קנייה באתר"]].map(([value, text]) => (
                      <label key={value} className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                        <input type="radio" name="splitScope" checked={splitScope === value} onChange={() => setSplitScope(value)} className="accent-red-600" />
                        {text}
                      </label>
                    ))}
                  </div>
                )}

                <SplitBox results={results} sameCity={results.mode === "store" && splitScope === "city"} />

                {full.length > 0 && (
                  <div className="flex items-center justify-between">
                    <h2 className="font-black text-slate-800 text-lg">
                      {results.mode === "store" ? "סניפים שמוכרים את כל הרשימה" : "רשתות שמוכרות את כל הרשימה"}
                    </h2>
                    <span className="text-xs text-slate-400">{full.length}</span>
                  </div>
                )}

                {savings != null && savings > 0.5 && (
                  <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-center">
                    <p className="text-green-700 font-bold">💰 חיסכון עד <strong>{money(savings)}</strong> בין הזול ליקר</p>
                  </div>
                )}

                {full.map((row, idx) => <ResultCard key={row.chain_id} row={row} best={idx === 0} onPdf={() => pdfForRow(row, results.notFound)} />)}

                {results.partial.length > 0 && (
                  <>
                    {full.length > 0 && <h3 className="font-bold text-slate-600 pt-2">רשתות שחסרים בהן מוצרים מהרשימה</h3>}
                    {results.partial.map(row => <ResultCard key={row.chain_id} row={row} onPdf={() => pdfForRow(row, results.notFound)} />)}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function SplitBox({ results, sameCity }) {
  const splits = useMemo(() => results.found >= 2 ? findSplits(results.rows, sameCity) : {}, [results, sameCity]);
  const single = results.full[0];
  const shown = [];
  // A split is shown when it is cheaper than the cheapest single place or buys more of the list.
  const worth = s => s && (single ? s.covered >= results.found && s.total < single.total - 0.001
    : s.covered > Math.max(0, ...results.partial.map(r => r.lines.length - r.missing)));
  if (worth(splits[2])) shown.push(splits[2]);
  if (worth(splits[3]) && better(splits[3], splits[2])) shown.push(splits[3]);
  if (shown.length === 0) return null;
  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
      <div className="flex items-center gap-2 font-black text-amber-800">
        <Split className="w-5 h-5" /> 💡 פיצול קנייה
      </div>
      {shown.map(s => (
        <div key={s.parts.length} className="bg-white rounded-lg border border-amber-100 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <p className="font-bold text-slate-800">פיצול ל־{s.parts.length} {results.mode === "store" ? "סניפים" : "רשתות"}: {money(s.total)}</p>
              <PdfButton onClick={() => pdfForSplit(s, results.rows[0]?.lines || [], results.notFound, results.mode === "store" ? "סניפים" : "רשתות")} />
            </div>
            {single && s.covered >= results.found
              ? <span className="text-sm font-bold text-green-700">חיסכון {money(single.total - s.total)} לעומת {single.chain_name}</span>
              : <span className="text-sm font-bold text-green-700">{s.covered >= results.found ? "משלים את כל הרשימה" : `${s.covered} מתוך ${results.found} מוצרים`}</span>}
          </div>
          {s.parts.map(p => (
            <div key={p.row.chain_id + (p.row.store?.store_id || "")} className="border-t border-slate-100 pt-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-slate-700">
                  {p.row.chain_name}
                  {p.row.store && <span className="font-normal text-slate-500"> · {p.row.store.online ? "קנייה באתר" : `${p.row.store.name}${p.row.store.city ? `, ${p.row.store.city}` : ""}`}</span>}
                </span>
                <span className="font-bold text-slate-800 shrink-0">{money(p.total)}</span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {p.lines.map(l => `${l.item.product_name}${(l.item.qty || 1) > 1 ? ` ×${l.item.qty}` : ""}`).join(" · ")}
              </p>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function ResultCard({ row, best = false, onPdf }) {
  const store = row.store;
  return (
    <div className={`bg-white rounded-xl border shadow-sm overflow-hidden ${best ? "border-green-200" : "border-slate-100"}`}>
      <div className={`px-4 py-3 flex items-center justify-between gap-3 ${best ? "bg-green-50 border-b border-green-100" : "border-b border-slate-50"}`}>
        <div className="flex items-center gap-2 min-w-0">
          {best ? <Trophy className="w-4 h-4 text-green-500 shrink-0" /> : <Store className="w-4 h-4 text-slate-400 shrink-0" />}
          <div className="min-w-0">
            <p className="font-bold text-slate-800">{row.chain_name}</p>
            {store && (
              <p className="text-xs text-slate-500 truncate">
                {store.online ? "קנייה באתר" : "סניף"} {store.name}{store.city ? ` · ${store.city}` : ""}{store.address && !store.online ? ` · ${store.address}` : ""}
              </p>
            )}
            {row.missing > 0 && <p className="text-xs font-bold text-amber-600">חסרים {row.missing} מוצרים מהרשימה</p>}
          </div>
        </div>
        <div className="text-left shrink-0">
          <div className={`text-xl font-black ${best ? "text-green-600" : "text-slate-800"}`}>{money(row.total)}</div>
          {best && <div className="text-xs text-green-500 font-bold">הכי זול! 🏆</div>}
          {row.missing > 0 && <div className="text-[11px] text-slate-400">על {row.lines.length - row.missing} מוצרים</div>}
          {onPdf && <div className="mt-1"><PdfButton onClick={onPdf} /></div>}
        </div>
      </div>
      <div className="px-4 py-2 space-y-1">
        {row.lines.map(({ item, price, sum }) => (
          <div key={item.barcode} className="flex items-center justify-between text-sm py-0.5">
            <span className={`text-xs truncate flex-1 ml-2 ${price == null ? "text-slate-300 line-through" : "text-slate-600"}`}>{item.product_name}</span>
            <span className="text-slate-500 text-xs shrink-0">
              {price == null ? "לא נמכר כאן" : `×${item.qty || 1} × ${money(price)} = ${money(sum)}`}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}