import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Search, RotateCcw, ArrowRight } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { priceRpc } from "@/components/pricecomparison/priceApi";

const PAGE = 50;
const key = item => item.scope + "|" + item.code;

// Admin screen: every product once per barcode, its category (תחום), and moving products between categories.
export default function AdminProductCategories() {
  const [access, setAccess] = useState("checking");
  const [categories, setCategories] = useState([]);
  const [filter, setFilter] = useState({ query: "", category: "", manual: "" });
  const [typed, setTyped] = useState("");
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(new Set());
  const [target, setTarget] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const request = useRef(0);

  useEffect(() => {
    base44.auth.me().then(u => setAccess(u?.role === "admin" ? "admin" : "forbidden")).catch(() => setAccess("forbidden"));
    priceRpc("price_v2_categories").then(setCategories).catch(() => setCategories([]));
  }, []);

  async function load() {
    const sequence = ++request.current;
    setLoading(true); setError("");
    try {
      const r = await base44.functions.invoke("adminProductCategories", { action: "list", ...filter, offset });
      if (sequence !== request.current) return;
      setData({ items: r?.data?.items || [], total: r?.data?.total || 0 });
    } catch {
      if (sequence === request.current) setError("לא הצלחנו לטעון את המוצרים. נסו שוב.");
    } finally { if (sequence === request.current) setLoading(false); }
  }
  useEffect(() => { if (access === "admin") load(); }, [access, filter, offset]);

  const label = id => categories.find(c => c.category === id)?.label || id;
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

  async function save(action, items, category) {
    setSaving(true); setNotice(""); setError("");
    try {
      const r = await base44.functions.invoke("adminProductCategories", { action, items, category });
      const n = r?.data?.updated ?? 0;
      setNotice(action === "reset" ? `${n} מוצרים הוחזרו למיון האוטומטי.` : `${n} מוצרים הועברו ל"${label(category)}".`);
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

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Link to="/Admin" className="inline-flex items-center gap-1 text-sm text-teal-700 mb-3"><ArrowRight size={16} />חזרה ללוח הבקרה</Link>
        <h1 className="text-3xl font-black text-slate-900">תחומי מוצרים</h1>
        <p className="text-slate-500 mt-1">כל מוצר מופיע פעם אחת לכל ברקוד. תחום שנקבע כאן חל בכל הרשתות, והמיון האוטומטי לא ישנה אותו.</p>

        <form className="flex flex-wrap gap-2 mt-6" onSubmit={e => { e.preventDefault(); setOffset(0); setFilter({ ...filter, query: typed.trim() }); }}>
          <div className="relative flex-1 min-w-[220px]">
            <Search size={16} className="absolute right-3 top-3 text-slate-400" />
            <input value={typed} onChange={e => setTyped(e.target.value)} placeholder="חיפוש לפי שם מוצר או ברקוד"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-9 pl-3" />
          </div>
          <select value={filter.category} onChange={e => { setOffset(0); setFilter({ ...filter, category: e.target.value }); }}
            className="rounded-lg border border-slate-200 bg-white p-2" aria-label="תחום">
            <option value="">כל התחומים</option>
            {categories.map(c => <option key={c.category} value={c.category}>{c.label}</option>)}
          </select>
          <select value={filter.manual} onChange={e => { setOffset(0); setFilter({ ...filter, manual: e.target.value }); }}
            className="rounded-lg border border-slate-200 bg-white p-2" aria-label="מקור הסיווג">
            <option value="">אוטומטי וידני</option>
            <option value="auto">רק מיון אוטומטי</option>
            <option value="manual">רק מה ששיניתי ידנית</option>
          </select>
          <button className="rounded-lg bg-teal-600 text-white px-5 py-2 font-bold">חיפוש</button>
        </form>

        <div className="sticky top-0 z-10 mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-teal-100 bg-teal-50 p-3">
          <span className="font-semibold">{selected.size} מסומנים</span>
          <select value={target} onChange={e => setTarget(e.target.value)} className="rounded-lg border border-slate-200 bg-white p-2" aria-label="העבר לתחום">
            <option value="">העבר לתחום…</option>
            {categories.map(c => <option key={c.category} value={c.category}>{c.label}</option>)}
          </select>
          <button disabled={!selected.size || !target || saving} onClick={() => save("set", asItems(selected), target)}
            className="rounded-lg bg-teal-600 text-white px-4 py-2 font-bold disabled:opacity-40">העבר</button>
          <button disabled={!selected.size || saving} onClick={() => save("reset", asItems(selected))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 disabled:opacity-40">
            <RotateCcw size={15} />החזר למיון אוטומטי
          </button>
          {saving && <Loader2 className="animate-spin" size={18} />}
          {notice && <span className="text-green-700">{notice}</span>}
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
                <th className="p-2 text-right w-56">תחום</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map(item => (
                <tr key={key(item)} className="border-t border-slate-100 align-top">
                  <td className="p-2"><input type="checkbox" checked={selected.has(key(item))} onChange={() => toggle(item)} aria-label={"סמן " + item.name} /></td>
                  <td className="p-2">
                    <div className="font-medium text-slate-900">{item.name}</div>
                    {item.manufacturer && !/^-+$/.test(item.manufacturer) && <div className="text-xs text-slate-500">{item.manufacturer}</div>}
                  </td>
                  <td className="p-2 text-slate-600 whitespace-nowrap">{item.barcode}</td>
                  <td className="p-2 text-xs text-slate-500">{(item.chains || []).join(" · ")}</td>
                  <td className="p-2">
                    <select value={item.category} disabled={saving} aria-label={"תחום של " + item.name}
                      onChange={e => save("set", [{ scope: item.scope, code: item.code }], e.target.value)}
                      className={"w-full rounded-lg border p-1.5 " + (item.manual ? "border-teal-400 bg-teal-50" : "border-slate-200 bg-white")}>
                      {categories.map(c => <option key={c.category} value={c.category}>{c.label}</option>)}
                    </select>
                    <div className="text-[11px] text-slate-500 mt-0.5">{item.manual ? "נקבע ידנית" : "מיון אוטומטי"}</div>
                  </td>
                </tr>
              ))}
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
