import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Tag, ShoppingCart, Loader2 } from "lucide-react";
import { addToShoppingList, getShoppingList } from "./ShoppingList";
import { priceRpc } from "@/components/pricecomparison/priceApi";
import ProductCard, { dateTime } from "@/components/pricecomparison/ProductCard";
import ProductSuggest from "@/components/pricecomparison/ProductSuggest";

const PAGE = 20;
const EMPTY = { mode: "promotions", query: "", label: "", chain: "", sub: "", city: "", store: "" };
const selectClass = "rounded-lg p-2 text-slate-800 max-w-full";

export default function PriceComparison() {
  const [query, setQuery] = useState("");
  const [view, setView] = useState(EMPTY);
  const [coverage, setCoverage] = useState({ chains: [], cities: [] });
  const [stores, setStores] = useState([]);
  const [rows, setRows] = useState([]);
  const [more, setMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cart, setCart] = useState(() => getShoppingList().map(p => p.barcode));
  const [retry, setRetry] = useState(0);
  const request = useRef(0);
  const controller = useRef(null);

  useEffect(() => {
    const c = new AbortController();
    priceRpc("price_v2_coverage", {}, c.signal)
      .then(r => setCoverage({ chains: r.chains || [], cities: r.cities || [] }))
      .catch(e => { if (e.name !== "AbortError") setError("לא ניתן לטעון את רשימת הרשתות כרגע."); });
    return () => c.abort();
  }, [retry]);

  // The store list is loaded only once the visitor narrowed it down to a sub-chain or a city.
  useEffect(() => {
    if (!view.sub && !view.city) { setStores([]); return; }
    const c = new AbortController();
    priceRpc("price_v2_stores", { p_chain: view.chain, p_sub_chain: view.sub, p_city: view.city }, c.signal)
      .then(r => setStores(r.stores || []))
      .catch(e => { if (e.name !== "AbortError") setStores([]); });
    return () => c.abort();
  }, [view.chain, view.sub, view.city]);

  async function load(start, append) {
    const sequence = ++request.current;
    controller.current?.abort();
    const c = new AbortController(); controller.current = c;
    setLoading(true); setError("");
    const [storeChain, storeSub, storeId] = view.store ? view.store.split(":") : ["", "", ""];
    try {
      const r = await priceRpc("price_v2_catalog", {
        p_query: view.query, p_mode: view.mode,
        p_chain: storeChain || view.chain, p_sub_chain: storeSub || view.sub,
        p_store: storeId, p_city: view.city, p_limit: PAGE, p_offset: start,
      }, c.signal);
      if (sequence !== request.current) return;
      if (!Array.isArray(r.results)) throw new Error("Invalid response");
      setRows(prev => append ? [...new Map([...prev, ...r.results].map(p => [p.product_id, p])).values()] : r.results);
      setOffset(start + r.results.length); setMore(r.has_more === true);
    } catch (e) {
      if (e.name !== "AbortError" && sequence === request.current) setError("לא הצלחנו לטעון את הנתונים. אפשר לנסות שוב.");
    } finally { if (sequence === request.current) setLoading(false); }
  }
  useEffect(() => {
    setRows([]); setOffset(0); setMore(false); load(0, false);
    return () => { request.current++; controller.current?.abort(); };
  }, [view, retry]);

  const chain = coverage.chains.find(c => c.chain_id === view.chain) || (coverage.chains.length === 1 ? coverage.chains[0] : null);
  const subs = chain?.sub_chains || [];
  const totalStores = coverage.chains.reduce((sum, c) => sum + c.stores, 0);
  function add(p) {
    addToShoppingList({ barcode: p.barcode, product_name: p.product_name });
    setCart(getShoppingList().map(x => x.barcode));
  }
  const heading = view.mode === "promotions" ? "מוצרים המשתתפים במבצעים ובהטבות"
    : view.mode === "search" ? (view.label || "תוצאות עבור " + view.query) : "כל המוצרים";

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-gradient-to-l from-red-700 to-red-600 text-white">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <h1 className="text-3xl font-black">השוואת מחירים ומבצעים</h1>
          <p className="mt-2 text-red-100">
            {coverage.chains.length ? coverage.chains.map(c => c.name).join(" · ") + " · " : ""}מחיר, תנאי מבצע והסניפים שבהם הוא תקף
          </p>
          <ProductSuggest value={query} onChange={setQuery}
            onSearch={text => setView({ ...view, mode: "search", query: text, label: "" })}
            onPick={item => {
              setQuery(item.product_name);
              // "#<id>" asks the catalog for exactly this product.
              setView({ ...view, mode: "search", query: "#" + item.product_id, label: item.product_name });
            }} />
          <div className="flex flex-wrap gap-2 mt-3">
            {coverage.chains.length > 1 && (
              <select aria-label="רשת" value={view.chain} className={selectClass}
                onChange={e => {
                  const picked = coverage.chains.find(c => c.chain_id === e.target.value);
                  // A chain that publishes no promotions file would show an empty "on promotion" list: show all its products.
                  const mode = picked && !picked.promo_time && view.mode === "promotions" ? "branch" : view.mode;
                  setView({ ...view, mode, chain: e.target.value, sub: "", store: "" });
                }}>
                <option value="">כל הרשתות</option>
                {coverage.chains.map(c => <option key={c.chain_id} value={c.chain_id}>{c.name}</option>)}
              </select>
            )}
            {!!subs.length && (
              <select aria-label="תת רשת" value={view.sub} className={selectClass}
                onChange={e => setView({ ...view, chain: chain.chain_id, sub: e.target.value, store: "" })}>
                <option value="">כל תתי־הרשתות</option>
                {subs.map(s => <option key={s.sub_chain_id} value={s.sub_chain_id}>{s.name} ({s.stores})</option>)}
              </select>
            )}
            {!!coverage.cities.length && (
              <select aria-label="עיר" value={view.city} className={selectClass}
                onChange={e => setView({ ...view, city: e.target.value, store: "" })}>
                <option value="">כל הערים</option>
                {coverage.cities.map(c => <option key={c.city} value={c.city}>{c.city} ({c.stores})</option>)}
              </select>
            )}
            {!!stores.length && (
              <select aria-label="סניף" value={view.store} className={selectClass}
                onChange={e => setView({ ...view, store: e.target.value })}>
                <option value="">כל הסניפים ({stores.length})</option>
                {stores.map(s => {
                  const key = [s.chain_id, s.sub_chain_id, s.store_id].join(":");
                  return <option key={key} value={key}>{s.name}</option>;
                })}
              </select>
            )}
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <button onClick={() => { setQuery(""); setView({ ...view, mode: "promotions", query: "", label: "" }); }}
              className="flex gap-2 items-center rounded-xl bg-orange-500 px-4 py-2 font-bold"><Tag size={18} />מוצרים במבצע</button>
            <button onClick={() => { setQuery(""); setView({ ...view, mode: "branch", query: "", label: "" }); }}
              className="rounded-xl bg-white/15 px-4 py-2">כל המוצרים</button>
            <Link to="/ShoppingList" className="flex gap-2 items-center rounded-xl bg-white text-red-700 px-4 py-2">
              <ShoppingCart size={18} />רשימת קניות ({cart.length})
            </Link>
          </div>
        </div>
      </header>
      <div className="max-w-4xl mx-auto px-4 py-6">
        <details className="bg-white border rounded-xl p-3 mb-5 text-sm">
          <summary className="cursor-pointer">כיסוי ההשוואה: {coverage.chains.length} רשתות, {totalStores} סניפים — מועדי עדכון</summary>
          <p className="my-2 text-slate-500">המידע מקובצי שקיפות המחירים שהרשתות מפרסמות לפי חוק.</p>
          <ul className="space-y-2">
            {coverage.chains.map(c => (
              <li key={c.chain_id}>
                <strong>{c.name}</strong> · {c.stores} סניפים · מחירים: {dateTime(c.price_time)} · מבצעים: {dateTime(c.promo_time)}
                {c.stale_stores > 0 && <strong className="text-amber-800"> · ב־{c.stale_stores} סניפים הנתונים לא עודכנו מעל 48 שעות</strong>}
              </li>
            ))}
          </ul>
        </details>
        <h2 className={"text-xl font-bold " + (view.chain ? "mb-1" : "mb-4")}>{heading} <span className="text-sm font-normal text-slate-500">({rows.length} מוצגים)</span></h2>
        {view.chain && (
          <p className="text-sm text-slate-600 mb-4">
            מוצגים המוצרים של {coverage.chains.find(c => c.chain_id === view.chain)?.name || "הרשת שנבחרה"}, ולצדם המחירים בשאר הרשתות להשוואה.
          </p>
        )}
        {error && (
          <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4">
            {error} <button className="underline font-bold" onClick={() => setRetry(x => x + 1)}>נסה שוב</button>
          </div>
        )}
        <div className="space-y-4">
          {rows.map(p => <ProductCard key={p.product_id} product={p} inCart={cart.includes(p.barcode)} onAdd={add} />)}
        </div>
        {loading && <div role="status" className="flex justify-center items-center gap-2 p-8"><Loader2 className="animate-spin" />טוען נתונים...</div>}
        {!loading && !error && rows.length === 0 && (
          <div className="text-center p-10 text-slate-500">
            {view.mode === "promotions" ? (
              <>
                <p>לא נמצאו מוצרים במבצע בבחירה הזו.</p>
                <button onClick={() => setView({ ...view, mode: "branch", query: "", label: "" })}
                  className="mt-3 rounded-xl bg-red-600 text-white px-6 py-2">הצג את כל המוצרים</button>
              </>
            ) : <p>לא נמצאו מוצרים מתאימים בסניפים שנבחרו.</p>}
          </div>
        )}
        {!loading && more && <button onClick={() => load(offset, true)} className="block mx-auto my-6 rounded-xl bg-red-600 text-white px-8 py-3">הצג מוצרים נוספים</button>}
      </div>
    </main>
  );
}
