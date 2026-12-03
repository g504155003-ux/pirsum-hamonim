import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Search, RotateCcw, ArrowRight, Check } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { priceRpc } from "@/components/pricecomparison/priceApi";

const PAGE = 50;
const key = item => item.scope + "|" + item.code;

// Admin screen: every product once per barcode, its category (תחום) and sub-category (תת־תחום).
// Changes in a row are kept as a draft until "אשר"; a saved row stays where it is until the list is reloaded.
export default function AdminProductCategories() {
  const [access, setAccess] = useState("checking");
  const [categories, setCategories] = useState([]);
  const [filter, setFilter] = useState({ query: "", category: "", subcategory: "", manual: "" });
  const [typed, setTyped] = useState("");
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(new Set());
  const [target, setTarget] = useState({ category: "", subcategory: "" });
  const [drafts, setDrafts] = useState({});
  const [rowState, setRowState] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  // site switches for product photos: Open Food Facts and Rami Levy's image server (null = not loaded yet)
  const [photos, setPhotos] = useState(null);
  const [photosSaving, setPhotosSaving] = useState("");
  const request = useRef(0);

  useEffect(() => {
    base44.auth.me().then(u => setAccess(u?.role === "admin" ? "admin" : "forbidden")).catch(() => setAccess("forbidden"));
    priceRpc("price_v2_categories").then(r => setCategories(Array.isArray(r) ? r : [])).catch(() => setCategories([]));
    priceRpc("price_v2_site_settings")
      .then(r => setPhotos({ off_images: r?.off_images === true, rami_levy_images: r?.rami_levy_images === true }))
      .catch(() => setPhotos(null));
  }, []);

  async function togglePhotos(key) {
    const next = !photos?.[key];
    setPhotosSaving(key); setError("");
    try {
      const r = await base44.functions.invoke("adminProductCategories", { action: "set_setting", key, on: next });
      if (typeof r?.data?.[key] !== "boolean") throw new Error("bad answer");
      setPhotos({ off_images: r.data.off_images === true, rami_levy_images: r.data.rami_levy_images === true });
    } catch {
      setError("לא הצלחנו לשנות את הגדרת התמונות. נסו שוב.");
    } finally { setPhotosSaving(""); }
  }

  async function load() {
    const sequence = ++request.current;
    setLoading(true); setError("");
    try {
      const r = await base44.functions.invoke("adminProductCategories", { action: "list", ...filter, offset });
      if (sequence !== request.current) return;
      setData({ items: r?.data?.items || [], total: r?.data?.total || 0 });
      setDrafts({}); setRowState({});
    } catch {
      if (sequence === request.current) setError("לא הצלחנו לטעון את המוצרים. נסו שוב.");
    } finally { if (sequence === request.current) setLoading(false); }
  }
  useEffect(() => { if (access === "admin") load(); }, [access, filter, offset]);

  const cat = id => categories.find(c => c.category === id);
  const label = id => cat(id)?.label || id;
  const subsOf = id => cat(id)?.subs || [];
  const subLabel = (c, s) => subsOf(c).find(x => x.sub === s)?.label || "";

  function toggle(item) {
    const next = new Set(selected); next.has(key(item)) ? next.delete(key(item)) : next.add(key(item)); setSelected(next);
  }
  const allOnPage = data.items.length > 0 && data.items.every(i => selected.has(key(i)));
  function togglePage() {
    const next = new Set(selected);
    data.items.forEach(i => allOnPage ? next.delete(key(i)) : next.add(key(i)));
    setSelected(next);
  }
  const asItems = keys => [...keys].map(k => { const [scope, code] = k.split("|"); return { scope, code }; });

  // the values shown in a row: its draft, else what is stored
  const shown = item => drafts[key(item)] || { category: item.category, subcategory: item.subcategory || "" };
  const changed = item => {
    const d = drafts[key(item)];
    return !!d && (d.category !== item.category || (d.subcategory || "") !== (item.subcategory || ""));
  };
  function edit(item, patch) {
    const current = shown(item);
    const next = { ...current, ...patch };
    // a new category starts without a sub-category: chosen automatically unless one is picked
    if (patch.category && patch.category !== current.category) next.subcategory = "";
    setDrafts({ ...drafts, [key(item)]: next });
    setRowState({ ...rowState, [key(item)]: undefined });
  }

  // stored values are updated in place, so the row does not leave the list
  function applyLocally(keys, values) {
    setData(prev => ({ ...prev, items: prev.items.map(i => keys.has(key(i)) ? { ...i, ...values(i), manual: true } : i) }));
  }

  async function confirmRow(item) {
    const d = shown(item);
    const k = key(item);
    setRowState({ ...rowState, [k]: "saving" });
    try {
      await base44.functions.invoke("adminProductCategories",
        { action: "set", items: [{ scope: item.scope, code: item.code }], category: d.category, subcategory: d.subcategory });
      const r = await base44.functions.invoke("adminProductCategories",
        { action: "list", query: item.barcode, category: "", subcategory: "", manual: "", offset: 0 });
      const fresh = (r?.data?.items || []).find(i => key(i) === k);
      applyLocally(new Set([k]), () => ({ category: d.category, subcategory: fresh?.subcategory ?? d.subcategory }));
      setDrafts(prev => { const n = { ...prev }; delete n[k]; return n; });
      setRowState(prev => ({ ...prev, [k]: "saved" }));
    } catch {
      setRowState(prev => ({ ...prev, [k]: "error" }));
    }
  }

  async function bulkMove() {
    setSaving(true); setNotice(""); setError("");
    const keys = new Set(selected);
    try {
      const r = await base44.functions.invoke("adminProductCategories",
        { action: "set", items: asItems(keys), category: target.category, subcategory: target.subcategory });
      const n = r?.data?.updated ?? 0;
      applyLocally(keys, i => ({ category: target.category, subcategory: target.subcategory || (i.category === target.category ? i.subcategory : "") }));
      const marks = {}; keys.forEach(k => { marks[k] = "saved"; });
      setRowState(prev => ({ ...prev, ...marks }));
      setNotice(`${n} מוצרים הועברו ל"${label(target.category)}${target.subcategory ? " · " + subLabel(target.category, target.subcategory) : ""}". רעננו את הרשימה כדי לראות את תת־התחום שנבחר אוטומטית.`);
      setSelected(new Set());
    } catch {
      setError("השמירה נכשלה. נסו שוב.");
    } finally { setSaving(false); }
  }

  async function bulkReset() {
    setSaving(true); setNotice(""); setError("");
    try {
      const r = await base44.functions.invoke("adminProductCategories", { action: "reset", items: asItems(selected) });
      setNotice(`${r?.data?.updated ?? 0} מוצרים הוחזרו למיון האוטומטי.`);
      setSelected(new Set());
      await load();
    } catch {
      setError("השמירה נכשלה. נסו שוב.");
    } finally { setSaving(false); }
  }

  if (access === "checking") return <div className="flex justify-center p-16"><Loader2 className="animate-spin" /></div>;
  if (access !== "admin") return <div dir="rtl" className="p-16 text-center text-slate-600">הדף זמין למנהלים בלבד.</div>;

  const pages = Math.max(1, Math.ceil(data.total / PAGE));
  const page = Math.floor(offset / PAGE) + 1;
  const pending = data.items.filter(changed).length;
  const selectClass = "rounded-lg border border-slate-200 bg-white p-2";

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <Link to="/Admin" className="inline-flex items-center gap-1 text-sm text-teal-700 mb-3"><ArrowRight size={16} />חזרה ללוח הבקרה</Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-black text-slate-900">תחומי מוצרים</h1>
          {[["off_images", "תמונות מ־Open Food Facts", "תמונות מוצרים ממאגר הפתוח Open Food Facts (מוצגות ראשונות, עם קרדיט)"],
            ["rami_levy_images", "תמונות מרמי לוי", "תמונות מוצרים ישירות משרת התמונות של רמי לוי, כשאין תמונה מ־Open Food Facts"]].map(([key, label, hint]) => {
            const on = photos?.[key] === true;
            return (
              <button key={key} type="button" role="switch" aria-checked={on} disabled={photos === null || !!photosSaving} onClick={() => togglePhotos(key)}
                title={hint}
                className={"inline-flex items-center gap-2 rounded-lg border px-3 py-2 font-bold disabled:opacity-50 " +
                  (on ? "border-teal-300 bg-teal-50 text-teal-800" : "border-slate-300 bg-white text-slate-600")}>
                <span className={"relative inline-block h-5 w-9 rounded-full transition-colors " + (on ? "bg-teal-600" : "bg-slate-300")}>
                  <span className={"absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all " + (on ? "right-0.5" : "right-[18px]")} />
                </span>
                {photosSaving === key ? <Loader2 size={15} className="animate-spin" /> : null}
                {label}: {photos === null ? "…" : on ? "פעיל" : "כבוי"}
              </button>
            );
          })}
          <Link to="/AdminProductMerges" className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700">
            איחוד מוצרים של רשתות ←
          </Link>
          <Link to="/AdminPriceFeedback" className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700">
            משובים מהמבקרים ←
          </Link>
        </div>
        <p className="text-slate-500 mt-1">
          כל מוצר מופיע פעם אחת לכל ברקוד. בחרו תחום ותת־תחום ולחצו "אשר". מה שנקבע כאן חל בכל הרשתות, והמיון האוטומטי לא ישנה אותו.
        </p>

        <form className="flex flex-wrap gap-2 mt-6" onSubmit={e => { e.preventDefault(); setOffset(0); setFilter({ ...filter, query: typed.trim() }); }}>
          <div className="relative flex-1 min-w-[220px]">
            <Search size={16} className="absolute right-3 top-3 text-slate-400" />
            <input value={typed} onChange={e => setTyped(e.target.value)} placeholder="חיפוש לפי שם מוצר או ברקוד"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-9 pl-3" />
          </div>
          <select value={filter.category} aria-label="תחום" className={selectClass}
            onChange={e => { setOffset(0); setFilter({ ...filter, category: e.target.value, subcategory: "" }); }}>
            <option value="">כל התחומים</option>
            {categories.map(c => <option key={c.category} value={c.category}>{c.label}</option>)}
          </select>
          {!!subsOf(filter.category).length && (
            <select value={filter.subcategory} aria-label="תת־תחום" className={selectClass}
              onChange={e => { setOffset(0); setFilter({ ...filter, subcategory: e.target.value }); }}>
              <option value="">כל תתי־התחום</option>
              {subsOf(filter.category).map(s => <option key={s.sub} value={s.sub}>{s.label}</option>)}
            </select>
          )}
          <select value={filter.manual} aria-label="מקור הסיווג" className={selectClass}
            onChange={e => { setOffset(0); setFilter({ ...filter, manual: e.target.value }); }}>
            <option value="">אוטומטי וידני</option>
            <option value="auto">רק מיון אוטומטי</option>
            <option value="manual">רק מה ששיניתי ידנית</option>
          </select>
          <button className="rounded-lg bg-teal-600 text-white px-5 py-2 font-bold">חיפוש</button>
          <button type="button" onClick={load} disabled={loading}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 disabled:opacity-40">רענון הרשימה</button>
        </form>

        <div className="sticky top-0 z-10 mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-teal-100 bg-teal-50 p-3">
          <span className="font-semibold">{selected.size} מסומנים</span>
          <select value={target.category} aria-label="העבר לתחום" className={selectClass}
            onChange={e => setTarget({ category: e.target.value, subcategory: "" })}>
            <option value="">העבר לתחום…</option>
            {categories.map(c => <option key={c.category} value={c.category}>{c.label}</option>)}
          </select>
          {!!subsOf(target.category).length && (
            <select value={target.subcategory} aria-label="תת־תחום להעברה" className={selectClass}
              onChange={e => setTarget({ ...target, subcategory: e.target.value })}>
              <option value="">תת־תחום אוטומטי</option>
              {subsOf(target.category).map(s => <option key={s.sub} value={s.sub}>{s.label}</option>)}
            </select>
          )}
          <button disabled={!selected.size || !target.category || saving} onClick={bulkMove}
            className="rounded-lg bg-teal-600 text-white px-4 py-2 font-bold disabled:opacity-40">העבר</button>
          <button disabled={!selected.size || saving} onClick={bulkReset}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 disabled:opacity-40">
            <RotateCcw size={15} />החזר למיון אוטומטי
          </button>
          {saving && <Loader2 className="animate-spin" size={18} />}
          {notice && <span className="text-green-700">{notice}</span>}
          {pending > 0 && <span className="text-amber-800 font-semibold">{pending} שינויים לא אושרו בעמוד הזה</span>}
        </div>

        {error && <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3">{error}</div>}

        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-2 w-8"><input type="checkbox" checked={allOnPage} onChange={togglePage} aria-label="סמן את כל העמוד" /></th>
                <th className="p-2 text-right">מוצר</th>
                <th className="p-2 text-right">ברקוד</th>
                <th className="p-2 text-right">רשתות</th>
                <th className="p-2 text-right w-48">תחום</th>
                <th className="p-2 text-right w-48">תת־תחום</th>
                <th className="p-2 w-24"></th>
              </tr>
            </thead>
            <tbody>
              {data.items.map(item => {
                const k = key(item);
                const d = shown(item);
                const dirty = changed(item);
                const state = rowState[k];
                const subs = subsOf(d.category);
                return (
                  <tr key={k} className={"border-t border-slate-100 align-top " + (dirty ? "bg-amber-50" : state === "saved" ? "bg-green-50" : "")}>
                    <td className="p-2"><input type="checkbox" checked={selected.has(k)} onChange={() => toggle(item)} aria-label={"סמן " + item.name} /></td>
                    <td className="p-2">
                      <div className="font-medium text-slate-900">{item.name}</div>
                      {item.manufacturer && !/^-+$/.test(item.manufacturer) && <div className="text-xs text-slate-500">{item.manufacturer}</div>}
                    </td>
                    <td className="p-2 text-slate-600 whitespace-nowrap">{item.barcode}</td>
                    <td className="p-2 text-xs text-slate-500">{(item.chains || []).join(" · ")}</td>
                    <td className="p-2">
                      <select value={d.category} aria-label={"תחום של " + item.name} onChange={e => edit(item, { category: e.target.value })}
                        className={"w-full rounded-lg border p-1.5 " + (item.manual ? "border-teal-400" : "border-slate-200") + " bg-white"}>
                        {categories.map(c => <option key={c.category} value={c.category}>{c.label}</option>)}
                      </select>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.manual ? "נקבע ידנית" : "מיון אוטומטי"}</div>
                    </td>
                    <td className="p-2">
                      {subs.length ? (
                        <select value={d.subcategory || ""} aria-label={"תת־תחום של " + item.name} onChange={e => edit(item, { subcategory: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 bg-white p-1.5">
                          {!d.subcategory && <option value="">בחירה אוטומטית</option>}
                          {subs.map(s => <option key={s.sub} value={s.sub}>{s.label}</option>)}
                        </select>
                      ) : <span className="text-xs text-slate-400">אין תתי־תחום</span>}
                    </td>
                    <td className="p-2 whitespace-nowrap">
                      <button type="button" disabled={!dirty || state === "saving"} onClick={() => confirmRow(item)}
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-600 text-white px-3 py-1.5 font-bold disabled:opacity-30">
                        {state === "saving" ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}אשר
                      </button>
                      {state === "saved" && !dirty && <div className="text-[11px] text-green-700 mt-0.5">נשמר</div>}
                      {state === "error" && <div className="text-[11px] text-red-700 mt-0.5">השמירה נכשלה</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {loading && <div className="flex justify-center items-center gap-2 p-6"><Loader2 className="animate-spin" />טוען…</div>}
          {!loading && !data.items.length && <p className="p-6 text-center text-slate-500">לא נמצאו מוצרים.</p>}
        </div>

        <div className="flex items-center justify-between mt-4 text-sm">
          <span className="text-slate-600">{data.total.toLocaleString("he-IL")} מוצרים · עמוד {page} מתוך {pages}</span>
          <div className="flex gap-2">
            <button disabled={offset === 0 || loading} onClick={() => setOffset(Math.max(0, offset - PAGE))}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 disabled:opacity-40">הקודם</button>
            <button disabled={page >= pages || loading} onClick={() => setOffset(offset + PAGE)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 disabled:opacity-40">הבא</button>
          </div>
        </div>
      </div>
    </main>
  );
}
