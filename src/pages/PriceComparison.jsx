import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Tag, ShoppingCart, Loader2 } from "lucide-react";
import { addToShoppingList, getShoppingList } from "./ShoppingList";
import { priceRpc } from "@/components/pricecomparison/priceApi";
import ProductCard, { dateTime } from "@/components/pricecomparison/ProductCard";
import ProductSuggest from "@/components/pricecomparison/ProductSuggest";
import PriceDisclaimer from "@/components/pricecomparison/PriceDisclaimer";
import ChainPicker from "@/components/pricecomparison/ChainPicker";
import MultiPicker from "@/components/pricecomparison/MultiPicker";
import BasketCompare from "@/components/pricecomparison/BasketCompare";
import SimilarDialog from "@/components/pricecomparison/SimilarDialog";
import { FeedbackBanner, FeedbackHost, openFeedback } from "@/components/pricecomparison/Feedback";
import LoginPrompt from "@/components/pricecomparison/LoginPrompt";
import { base44 } from "@/api/base44Client";

const PAGE = 20;
// "chains" are display chains: a chain id, or "<chain id>:<sub-chain name>" where sub-chains are shown as chains of their own.
// "back" is the list a search returns to once its text is cleared.
// "cities" and "stores" are lists too; a store is "<chain id>:<store id>".
const EMPTY = { mode: "branch", back: "branch", query: "", label: "", chains: [], cities: [], stores: [], category: "", subcategory: "" };
function splitChain(value) {
  const cut = value.indexOf(":");
  return cut < 0 ? [value, ""] : [value.slice(0, cut), value.slice(cut + 1)];
}

export default function PriceComparison() {
  const [query, setQuery] = useState("");
  const [view, setView] = useState(EMPTY);
  const [coverage, setCoverage] = useState({ chains: [], cities: [] });
  const [categories, setCategories] = useState([]);
  const [stores, setStores] = useState([]);
  const [rows, setRows] = useState([]);
  const [more, setMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [total, setTotal] = useState(null);
  const [totalError, setTotalError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cart, setCart] = useState(() => getShoppingList().map(p => p.barcode));
  const [simCounts, setSimCounts] = useState({});
  const [similarOf, setSimilarOf] = useState(null);
  // The page is open to everyone; saving to the shopping list needs an account.
  const [signedIn, setSignedIn] = useState(null);
  const [askLogin, setAskLogin] = useState(false);
  useEffect(() => { base44.auth.me().then(u => setSignedIn(!!u)).catch(() => setSignedIn(false)); }, []);
  // How many similar products each shown card has; fetched after the cards, so it never slows them down.
  useEffect(() => {
    const ids = rows.map(p => p.product_id).filter(id => simCounts[id] === undefined).slice(0, 60);
    if (!ids.length) return;
    const c = new AbortController();
    priceRpc("price_v2_similar_counts", { p_ids: ids }, c.signal)
      .then(r => setSimCounts(prev => {
        const next = { ...prev };
        ids.forEach(id => { next[id] = r[id] || { same: 0, alt: 0 }; });
        return next;
      }))
      .catch(() => {});
    return () => c.abort();
  }, [rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const [retry, setRetry] = useState(0);
  // the chains the product cards compare between (empty = all); it does not change which products are listed
  const [compare, setCompare] = useState([]);
  // site switches from the admin page; photos stay off until the switch is known
  const [siteSettings, setSiteSettings] = useState({ off: false, rami: false });
  const request = useRef(0);
  const controller = useRef(null);
  const loadingRef = useRef(false);
  const loadMoreRef = useRef(null);

  useEffect(() => {
    const c = new AbortController();
    priceRpc("price_v2_coverage", {}, c.signal)
      .then(r => setCoverage({ chains: r.brands || r.chains || [], cities: r.cities || [] }))
      .catch(e => { if (e.name !== "AbortError") setError("לא ניתן לטעון את רשימת הרשתות כרגע."); });
    priceRpc("price_v2_categories", {}, c.signal)
      .then(r => setCategories(Array.isArray(r) ? r : []))
      .catch(() => setCategories([]));
    priceRpc("price_v2_site_settings", {}, c.signal)
      .then(r => setSiteSettings({ off: r?.off_images === true, rami: r?.rami_levy_images === true }))
      .catch(() => {});
    return () => c.abort();
  }, [retry]);

  const [chainId, brand] = view.chains.length === 1 ? splitChain(view.chains[0]) : ["", ""];
  const chainParam = view.chains.join(",");

  // All stores are loaded once; the store list shows those of the chosen chains and cities.
  const [allStores, setAllStores] = useState([]);
  const narrowed = view.chains.length > 0 || view.cities.length > 0;
  useEffect(() => {
    if (!narrowed || allStores.length) return;
    const c = new AbortController();
    priceRpc("price_v2_stores", { p_chain: "", p_sub_chain: "", p_city: "" }, c.signal)
      .then(r => setAllStores(r.stores || []))
      .catch(() => {});
    return () => c.abort();
  }, [narrowed]);
  useEffect(() => {
    if (!narrowed) { setStores([]); return; }
    const chains = new Set(view.chains), cities = new Set(view.cities);
    setStores(allStores.filter(s =>
      (!chains.size || chains.has(s.chain_id) || chains.has(s.chain_id + ":" + s.sub_chain)) &&
      (!cities.size || cities.has(s.city))));
  }, [allStores, chainParam, view.cities.join("|")]);

  // A search ends when its text is cleared or a category is picked: the list it came from is shown again.
  const leaveSearch = v => (v.mode === "search" ? { ...v, mode: v.back || "branch", query: "", label: "" } : v);
  const startSearch = (v, patch) => ({ ...v, ...patch, mode: "search", back: v.mode === "search" ? v.back : v.mode });

  async function load(start, append) {
    if (append && loadingRef.current) return;
    loadingRef.current = true;
    const sequence = ++request.current;
    controller.current?.abort();
    const c = new AbortController(); controller.current = c;
    setLoading(true); setError("");
    try {
      const r = await priceRpc("price_v2_catalog", {
        p_query: view.query, p_mode: view.mode,
        p_chain: brand ? chainId : chainParam, p_sub_chain: brand,
        p_store: view.stores.join("|"), p_city: view.cities.join("|"), p_limit: PAGE, p_offset: start, p_category: view.category, p_subcategory: view.subcategory,
      }, c.signal);
      if (sequence !== request.current) return;
      if (!Array.isArray(r.results)) throw new Error("Invalid response");
      setRows(prev => append ? [...new Map([...prev, ...r.results].map(p => [p.product_id, p])).values()] : r.results);
      setOffset(start + r.results.length); setMore(r.has_more === true);
    } catch (e) {
      if (e.name !== "AbortError" && sequence === request.current) setError("לא הצלחנו לטעון את הנתונים. אפשר לנסות שוב.");
    } finally {
      if (sequence === request.current) {
        loadingRef.current = false;
        setLoading(false);
      }
    }
  }
  useEffect(() => {
    setRows([]); setOffset(0); setMore(false);
    load(0, false);
    return () => {
      request.current++;
      controller.current?.abort();
      loadingRef.current = false;
    };
  }, [view, retry]);

  // Exact count is requested once for each filter/search selection, never per page.
  useEffect(() => {
    const c = new AbortController();
    setTotal(null);
    setTotalError(false);
    priceRpc("price_v2_total", {
      p_query: view.query, p_mode: view.mode,
      p_chain: brand ? chainId : chainParam, p_sub_chain: brand,
      p_store: view.stores.join("|"), p_city: view.cities.join("|"), p_category: view.category, p_subcategory: view.subcategory,
    }, c.signal).then(r => {
      if (Number.isSafeInteger(Number(r.total)) && Number(r.total) >= 0) setTotal(Number(r.total));
      else setTotalError(true);
    }).catch(e => { if (e.name !== "AbortError") setTotalError(true); });
    return () => c.abort();
  }, [view, retry]);

  // The sentinel enters the viewport near the bottom and fetches 20 more items automatically.
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !more || loading || error) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting) && !loadingRef.current) load(offset, true);
    }, { rootMargin: "360px 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [view, retry, offset, more, loading, error]);

  const totalStores = coverage.chains.reduce((sum, c) => sum + c.stores, 0);
  const activeCategory = categories.find(c => c.category === view.category);
  const activeSubs = activeCategory?.subs || [];
  function add(p) {
    if (signedIn === false) { setAskLogin(true); return; }
    addToShoppingList({ barcode: p.barcode, product_id: p.product_id, product_name: p.product_name });
    setCart(getShoppingList().map(x => x.barcode));
  }
  const heading = view.mode === "promotions" ? "מוצרים המשתתפים במבצעים ובהטבות"
    : view.mode === "search" ? (view.label || "תוצאות עבור " + view.query) : "כל המוצרים";

  return (
    <main dir="rtl" className="min-h-screen bg-[#F3F6F5] text-[#0E2A2F]">
      <header className="mx-auto max-w-[1280px] px-4 pt-4 text-white sm:pt-5">
        <div className="relative overflow-hidden rounded-3xl bg-[#0B2F33] px-5 py-7 sm:rounded-[28px] sm:px-8 sm:py-10 lg:px-10">
          <div className="pointer-events-none absolute -left-28 -top-28 h-80 w-80 rounded-full bg-[#0F4A4D]" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-40 left-20 hidden h-64 w-64 rounded-full bg-[#123F44] sm:block" aria-hidden="true" />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 max-w-3xl flex-1">
          <h1 className="text-[32px] font-extrabold leading-tight tracking-tight sm:text-5xl">השוואת מחירים ומבצעים</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#B8D6D2] sm:text-base">
            מחיר, תנאי מבצע והסניפים שבהם הוא תקף
          </p>
          <ProductSuggest value={query}
            onChange={text => {
              setQuery(text);
              if (!text.trim() && view.mode === "search") setView(leaveSearch(view));
            }}
            onSearch={text => setView(text.trim() ? startSearch(view, { query: text, label: "" }) : leaveSearch(view))}
            onPick={item => {
              setQuery(item.product_name);
              // "#<id>" asks the catalog for exactly this product.
              setView(startSearch(view, { query: "#" + item.product_id, label: item.product_name }));
            }} />
          <FeedbackBanner />
          <div className="flex flex-wrap gap-2 mt-3">
            {coverage.chains.length > 1 && (
              <ChainPicker chains={coverage.chains} value={view.chains} label="מוצרים מרשתות"
                onChange={chains => {
                  const picked = coverage.chains.filter(c => chains.includes(c.chain_id));
                  // Chains that publish no promotions file would show an empty "on promotion" list: show all their products.
                  const noPromos = picked.length > 0 && picked.every(c => !c.promo_time);
                  const mode = noPromos && view.mode === "promotions" ? "branch" : view.mode;
                  setView({ ...view, mode, back: noPromos && view.back === "promotions" ? "branch" : view.back, chains, stores: [] });
                }} />
            )}
            {coverage.chains.length > 1 && (
              <ChainPicker chains={coverage.chains} value={compare} onChange={setCompare} label="השוואה בין" />
            )}
            {!!coverage.cities.length && (
              <MultiPicker label="ערים" allLabel="כל הערים" noun="ערים" searchable value={view.cities}
                items={coverage.cities.map(c => ({ value: c.city, label: c.city, hint: `${c.stores} סניפים` }))}
                onChange={cities => setView({ ...view, cities, stores: [] })} />
            )}
            {!!stores.length && (
              <MultiPicker label="סניפים" allLabel={`כל הסניפים (${stores.length})`} noun="סניפים" searchable={stores.length > 10}
                value={view.stores.filter(k => stores.some(s => s.chain_id + ":" + s.store_id === k))}
                items={stores.map(s => ({ value: s.chain_id + ":" + s.store_id, label: s.name + (s.city && !String(s.name).includes(s.city) ? " · " + s.city : ""),
                  hint: s.sub_chain || s.chain_name || "" }))}
                onChange={list => setView({ ...view, stores: list })} />
            )}
          </div>
          {coverage.chains.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-sm text-[#9CCFC8]">רשתות משתתפות:</span>
              {coverage.chains.slice(0, 7).map(c => (
                <span key={c.chain_id} className="rounded-full bg-[#0F4044] px-3 py-1 text-sm text-[#E3F4F1]">{c.name}</span>
              ))}
              {coverage.chains.length > 7 && (
                <span className="rounded-full border border-dashed border-[#2F7D79] px-3 py-1 text-sm font-semibold text-[#7FE3D4]">+{coverage.chains.length - 7} רשתות נוספות</span>
              )}
            </div>
          )}
          </div>
          <div className="grid shrink-0 grid-cols-3 gap-3 lg:w-[280px] lg:grid-cols-2">
            <div className="rounded-2xl bg-[#12474B] px-4 py-4 sm:px-5 lg:col-span-2">
              <div className="text-2xl font-extrabold leading-tight sm:text-4xl">{total !== null ? total.toLocaleString("he-IL") : "—"}</div>
              <div className="mt-0.5 text-xs text-[#9CCFC8] sm:text-sm">מוצרים בתצוגה</div>
            </div>
            <div className="rounded-2xl bg-[#12474B] px-4 py-4 sm:px-5">
              <div className="text-2xl font-extrabold leading-tight sm:text-3xl">{coverage.chains.length || "—"}</div>
              <div className="mt-0.5 text-xs text-[#9CCFC8] sm:text-sm">רשתות</div>
            </div>
            <div className="rounded-2xl bg-[#12474B] px-4 py-4 sm:px-5">
              <div className="text-2xl font-extrabold leading-tight sm:text-3xl">{totalStores ? totalStores.toLocaleString("he-IL") : "—"}</div>
              <div className="mt-0.5 text-xs text-[#9CCFC8] sm:text-sm">סניפים</div>
            </div>
          </div>
          </div>
        </div>
      </header>
      <section className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 pt-5">
        <div role="group" aria-label="סוג מוצרים" className="inline-flex gap-1 rounded-2xl border border-[#DCE5E3] bg-white p-1">
          <button onClick={() => { setQuery(""); setView({ ...view, mode: "promotions", back: "promotions", query: "", label: "" }); }}
            className={"flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 font-bold sm:px-5 " + (view.mode === "promotions" ? "bg-[#FF7A1A] text-[#1B0F05]" : "text-[#0E2A2F] hover:bg-[#F3F6F5]")}><Tag size={18} />מוצרים במבצע</button>
          <button onClick={() => { setQuery(""); setView({ ...view, mode: "branch", back: "branch", query: "", label: "" }); }}
            className={"min-h-11 rounded-xl px-4 py-2 font-semibold sm:px-5 " + (view.mode === "branch" ? "bg-[#0B2F33] text-white font-bold" : "text-[#0E2A2F] hover:bg-[#F3F6F5]")}>כל המוצרים</button>
        </div>
        <Link to="/ShoppingList" className="flex min-h-11 items-center gap-2.5 rounded-2xl border border-[#DCE5E3] bg-white px-5 py-2 font-bold text-[#0E2A2F] hover:bg-[#E6F6F3]">
          <ShoppingCart size={18} className="text-[#0B7F70]" />רשימת קניות
          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#0B2F33] px-1.5 text-[13px] font-bold text-white">{cart.length}</span>
        </Link>
      </section>
      <div className="mx-auto max-w-[1280px] px-4 py-6">
        <details className="mb-5 rounded-2xl border border-[#DCE5E3] bg-white px-5 py-3.5 text-sm [&>summary]:font-semibold">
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
        {!!categories.length && (
          <nav aria-label="תחומים" className="-mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <div className="flex gap-2 pb-1 sm:flex-wrap">
              {[{ category: "", label: "הכל" }, ...categories].map(c => {
                const active = view.category === c.category;
                return (
                  <button key={c.category || "all"} type="button" aria-pressed={active}
                    onClick={() => { if (view.mode === "search") setQuery(""); setView({ ...leaveSearch(view), category: c.category, subcategory: "" }); }}
                    className={"min-h-11 shrink-0 whitespace-nowrap rounded-full border px-5 py-2 text-[15px] font-semibold transition-colors " +
                      (active ? "border-[#0B2F33] bg-[#0B2F33] text-white" : "border-[#CBD7D4] bg-white text-[#0E2A2F] hover:border-[#0B7F70] hover:text-[#0B6F62]")}>
                    {c.label}
                  </button>
                );
              })}
            </div>
            {!!activeSubs.length && (
              <div className="mt-2 flex gap-2 rounded-2xl bg-[#E6F6F3] p-2 sm:flex-wrap" role="group" aria-label="תתי־תחום">
                {[{ sub: "", label: "הכל" }, ...activeSubs].map(s => {
                  const active = view.subcategory === s.sub;
                  return (
                    <button key={s.sub || "all"} type="button" aria-pressed={active}
                      onClick={() => { if (view.mode === "search") setQuery(""); setView({ ...leaveSearch(view), subcategory: s.sub }); }}
                      className={"shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors " +
                        (active ? "border-[#0B7F70] bg-[#0B7F70] text-white" : "border-[#BFE6DF] bg-white text-[#0B6F62] hover:border-[#0B7F70]")}>
                      {s.label}
                    </button>
                  );
                })}
              </div>
            )}
          </nav>
        )}
        <h2 className={"text-2xl font-extrabold tracking-tight sm:text-[28px] " + (view.chains.length || compare.length ? "mb-1" : "mb-4")}>{heading}{view.category && <span className="text-[#0B6F62]"> · {activeCategory?.label}{view.subcategory && " · " + (activeSubs.find(s => s.sub === view.subcategory)?.label || "")}</span>} <span className="text-sm font-normal text-slate-500">{total !== null ? `(${total.toLocaleString("he-IL")} מוצרים)` : totalError ? "(מספר המוצרים אינו זמין כעת)" : "(מחשב מספר מוצרים...)"}</span></h2>
        {view.chains.length > 0 && (
          <section className="mb-4 mt-2 rounded-2xl border border-[#BFE6DF] bg-[#F0FAF8] px-4 py-3">
            <p className="text-lg font-extrabold leading-snug text-[#0E2A2F] sm:text-xl">
              מוצגים המוצרים שנמכרים ב־<span className="text-[#0B6F62]">{coverage.chains.filter(c => view.chains.includes(c.chain_id)).map(c => c.name).join(", ") || "הרשתות שנבחרו"}</span>
              {compare.length ? "." : ", ולצדם המחירים בשאר הרשתות להשוואה."}
            </p>
            {/* "if you bought everything here": one basket comparison per chosen chain, in the chosen category */}
            <div className="mt-3 space-y-4">
              {view.chains.map(ck => (
                <div key={ck} className={view.chains.length > 1 ? "border-t border-[#BFE6DF] pt-3 first:border-0 first:pt-0" : ""}>
                  <BasketCompare chainKey={ck} chains={coverage.chains} category={view.category} subcategory={view.subcategory} />
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              הסל מחושב {view.category ? "לתחום שנבחר" : "לכל המוצרים"}, כל מוצר ביחידה אחת, לפי המחיר הנמוך ברשת (כולל מבצע פשוט הפתוח לכולם).
              כל רשת מושווית רק על המוצרים ששתי הרשתות מוכרות. פירות וירקות מחושבים בנפרד. החישוב לפי כל סניפי הרשת, גם כשנבחרה עיר או סניף.
            </p>
          </section>
        )}
        {compare.length > 0 && (
          <p className="text-sm text-slate-600 mb-4">
            ההשוואה בכרטיסים: {coverage.chains.filter(c => compare.includes(c.chain_id)).map(c => c.name).join(", ")} ·{" "}
            <button type="button" onClick={() => setCompare([])} className="font-semibold text-[#0B6F62] underline">הצגת כל הרשתות</button>
          </p>
        )}
        {error && (
          <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4">
            {error} <button className="underline font-bold" onClick={() => setRetry(x => x + 1)}>נסה שוב</button>
          </div>
        )}
        <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {rows.map(p => <ProductCard key={p.product_id + "|" + compare.join(",")} product={p} inCart={cart.includes(p.barcode)} onAdd={add} compare={compare} images={siteSettings}
            similar={simCounts[p.product_id]} onSimilar={setSimilarOf}
            onOpen={other => {
              // the other card of a merged product: weight vs. unit
              setQuery(other.name || "");
              setView(startSearch(view, { query: "#" + other.product_id, label: other.name || "", category: "", subcategory: "" }));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }} />)}
        </div>
        {loading && <div role="status" className="flex justify-center items-center gap-2 p-8"><Loader2 className="animate-spin" />טוען נתונים...</div>}
        {!loading && !error && rows.length === 0 && (
          <div className="text-center p-10 text-slate-500">
            {view.mode === "promotions" ? (
              <>
                <p>לא נמצאו מוצרים במבצע בבחירה הזו.</p>
                <button onClick={() => setView({ ...view, mode: "branch", back: "branch", query: "", label: "" })}
                  className="mt-3 min-h-11 rounded-xl bg-[#0B7F70] px-6 py-2 font-bold text-white hover:bg-[#096B5F]">הצג את כל המוצרים</button>
              </>
            ) : view.mode === "search" && /^\d{6,14}$/.test(String(view.query).trim()) ? (
              <>
                <p>המוצר עם הברקוד <bdi className="font-bold">{String(view.query).trim()}</bdi> לא נמצא במאגר{view.chains.length || view.cities.length || view.stores.length ? " ברשתות או בסניפים שנבחרו" : ""}.</p>
                <button type="button" onClick={() => openFeedback({ product: { product_name: "מוצר שלא נמצא", barcode: String(view.query).trim() } })}
                  className="mt-2 font-bold text-[#0B6F62] underline underline-offset-2">דווחו לנו</button>
              </>
            ) : <p>לא נמצאו מוצרים מתאימים בסניפים שנבחרו.</p>}
          </div>
        )}
        {more && <div ref={loadMoreRef} aria-hidden="true" className="h-1 w-full" />}
        <PriceDisclaimer className="mt-8" />
        <FeedbackHost page="השוואת מחירים" getContext={() => [
          view.query && `חיפוש: ${view.label || view.query}`,
          view.mode === "promotions" && "תצוגה: מבצעים",
          view.category && `תחום: ${activeCategory?.label || view.category}${view.subcategory ? ` / ${activeSubs.find(s => s.sub === view.subcategory)?.label || view.subcategory}` : ""}`,
          view.chains.length && `רשתות: ${view.chains.map(k => coverage.chains.find(c => c.chain_id === k)?.name || k).join(", ")}`,
          view.cities.length && `ערים: ${view.cities.join(", ")}`,
          view.stores.length && `סניפים: ${view.stores.length}`
        ].filter(Boolean).join(" · ")} />
        {askLogin && <LoginPrompt onClose={() => setAskLogin(false)} />}
        {similarOf && (
          <SimilarDialog product={similarOf} counts={simCounts[similarOf.product_id]} cart={cart} onAdd={add}
            onClose={() => setSimilarOf(null)}
            onOpen={item => {
              setSimilarOf(null);
              setQuery(item.product_name || "");
              setView(startSearch(view, { query: "#" + item.product_id, label: item.product_name || "", category: "", subcategory: "" }));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }} />
        )}
      </div>
    </main>
  );
}
