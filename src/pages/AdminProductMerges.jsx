import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Search, ArrowRight, Plus, X, RotateCcw, Scale, Package } from "lucide-react";
import { base44 } from "@/api/base44Client";

const PAGE = 30;
const KIND = { weight: "לפי משקל (מחיר לק\"ג)", unit: "לפי יחידה" };
const money = v => v == null ? "—" : Number(v).toLocaleString("he-IL", { style: "currency", currency: "ILS" });
const call = (action, args = {}) => base44.functions.invoke("adminProductCategories", { action, ...args }).then(r => r?.data);
const itemOf = m => ({ scope: m.scope, code: m.code });

function sold(m) {
  if (m.weighted) return "במשקל" + (m.uom ? " · " + m.uom : "");
  return "ליחידה" + (m.uom && m.uom !== "יחידות" ? " · " + m.uom : "");
}
function priceRange(m) {
  if (m.min_price == null) return "אין מחיר כרגע";
  return Number(m.min_price) === Number(m.max_price) ? money(m.min_price) : `${money(m.min_price)}–${money(m.max_price)}`;
}

// Admin screen: products each chain sells under its own code, merged into one card on the site.
// A product sold by weight in some chains and by the unit in others has two merges, one for each.
export default function AdminProductMerges() {
  const [access, setAccess] = useState("checking");
  const [filter, setFilter] = useState({ query: "", kind: "" });
  const [typed, setTyped] = useState("");
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState({ merges: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [titles, setTitles] = useState({});
  const [adding, setAdding] = useState(null);
  const [created, setCreated] = useState({ title: "", kind: "weight" });
  const request = useRef(0);

  useEffect(() => {
    base44.auth.me().then(u => setAccess(u?.role === "admin" ? "admin" : "forbidden")).catch(() => setAccess("forbidden"));
  }, []);

  async function load() {
    const sequence = ++request.current;
    setLoading(true); setError("");
    try {
      const r = await call("merges", { ...filter, offset });
      if (sequence !== request.current) return;
      setData({ merges: r?.merges || [], total: r?.total || 0 });
      setTitles({});
    } catch {
      if (sequence === request.current) setError("לא הצלחנו לטעון את האיחודים. נסו שוב.");
    } finally { if (sequence === request.current) setLoading(false); }
  }
  useEffect(() => { if (access === "admin") load(); }, [access, filter, offset]);

  async function act(tag, action, args, message) {
    setBusy(tag); setError(""); setNotice("");
    try {
      const r = await call(action, args);
      if (r?.error) throw new Error(r.error);
      setNotice(message);
      await load();
      return r;
    } catch {
      setError("השמירה נכשלה. נסו שוב.");
      return null;
    } finally { setBusy(""); }
  }

  async function createMerge(e) {
    e.preventDefault();
    const title = created.title.trim();
    if (title.length < 2) return;
    const r = await act("create", "merge_create", { title, kind: created.kind }, `נוצר איחוד "${title}". הוסיפו אליו מוצרים.`);
    if (r?.group_id) {
      setCreated({ title: "", kind: created.kind });
      setTyped(title); setOffset(0); setFilter({ query: title, kind: "" });
      setAdding(r.group_id);
    }
  }

  if (access === "checking") return <div className="flex justify-center p-16"><Loader2 className="animate-spin" /></div>;
  if (access !== "admin") return <div dir="rtl" className="p-16 text-center text-slate-600">הדף זמין למנהלים בלבד.</div>;

  const pages = Math.max(1, Math.ceil(data.total / PAGE));
  const page = Math.floor(offset / PAGE) + 1;

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 text-slate-800">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Link to="/AdminProductCategories" className="inline-flex items-center gap-1 text-sm text-teal-700 mb-3"><ArrowRight size={16} />חזרה לתחומי מוצרים</Link>
        <h1 className="text-3xl font-black text-slate-900">איחוד מוצרים</h1>
        <p className="text-slate-500 mt-1">
          מוצרים שלכל רשת יש להם קוד משלה (פירות, ירקות ועוד) מאוחדים לכרטיס אחד באתר. מוצר שנמכר בחלק מהרשתות במשקל ובחלק ליחידה
          מופיע בשני איחודים נפרדים. שינוי שתעשו כאן נשמר, והעדכון האוטומטי היומי לא ישנה אותו.
        </p>

        <form className="flex flex-wrap gap-2 mt-6" onSubmit={e => { e.preventDefault(); setOffset(0); setFilter({ ...filter, query: typed.trim() }); }}>
          <div className="relative flex-1 min-w-[220px]">
            <Search size={16} className="absolute right-3 top-3 text-slate-400" />
            <input value={typed} onChange={e => setTyped(e.target.value)} placeholder="חיפוש לפי שם האיחוד או שם מוצר ברשת"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-9 pl-3" />
          </div>
          <select value={filter.kind} aria-label="סוג האיחוד" className="rounded-lg border border-slate-200 bg-white p-2"
            onChange={e => { setOffset(0); setFilter({ ...filter, kind: e.target.value }); }}>
            <option value="">משקל ויחידה</option>
            <option value="weight">רק לפי משקל</option>
            <option value="unit">רק לפי יחידה</option>
          </select>
          <button className="rounded-lg bg-teal-600 text-white px-5 py-2 font-bold">חיפוש</button>
        </form>

        <form onSubmit={createMerge} className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-teal-100 bg-teal-50 p-3">
          <span className="font-semibold">איחוד חדש:</span>
          <input value={created.title} onChange={e => setCreated({ ...created, title: e.target.value })} placeholder="שם המוצר באתר, למשל: עגבניה"
            className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white p-2" />
          <select value={created.kind} onChange={e => setCreated({ ...created, kind: e.target.value })} aria-label="סוג האיחוד החדש"
            className="rounded-lg border border-slate-200 bg-white p-2">
            <option value="weight">לפי משקל</option>
            <option value="unit">לפי יחידה</option>
          </select>
          <button disabled={created.title.trim().length < 2 || !!busy} className="inline-flex items-center gap-1 rounded-lg bg-teal-600 text-white px-4 py-2 font-bold disabled:opacity-40">
            {busy === "create" ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}צור
          </button>
        </form>

        {notice && <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 text-green-800">{notice}</div>}
        {error && <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3">{error}</div>}

        <div className="mt-4 space-y-4">
          {data.merges.map(g => {
            const title = titles[g.group_id] ?? g.title;
            return (
              <section key={g.group_id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  {g.kind === "weight" ? <Scale size={18} className="text-teal-700" /> : <Package size={18} className="text-teal-700" />}
                  <input value={title} aria-label="שם האיחוד" onChange={e => setTitles({ ...titles, [g.group_id]: e.target.value })}
                    className="min-w-[160px] flex-1 rounded-lg border border-slate-200 p-1.5 text-lg font-bold" />
                  {title !== g.title && (
                    <button disabled={!!busy} onClick={() => act("t" + g.group_id, "merge_rename", { group: g.group_id, title }, "השם נשמר.")}
                      className="rounded-lg bg-teal-600 text-white px-3 py-1.5 font-bold disabled:opacity-40">שמור שם</button>
                  )}
                  {g.title_manual && title === g.title && (
                    <button disabled={!!busy} title="החזרת השם האוטומטי" onClick={() => act("t" + g.group_id, "merge_rename", { group: g.group_id, title: "" }, "השם חזר לשם האוטומטי.")}
                      className="text-xs text-slate-500 underline">שם אוטומטי</button>
                  )}
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs">{KIND[g.kind]}</span>
                  <span className="text-xs text-slate-500">{g.chains} רשתות · {g.members.length} מוצרים</span>
                  {busy.endsWith(String(g.group_id)) && <Loader2 size={16} className="animate-spin" />}
                </div>
                {g.other && (
                  <p className="mt-1 text-xs text-sky-800">
                    יש גם איחוד {g.other.kind === "weight" ? "לפי משקל" : "לפי יחידה"} לאותו מוצר: "{g.other.title}". באתר מוצג קישור בין שני הכרטיסים.
                  </p>
                )}

                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-slate-500">
                      <tr>
                        <th className="p-1.5 text-right">רשת</th>
                        <th className="p-1.5 text-right">שם ברשת</th>
                        <th className="p-1.5 text-right">קוד</th>
                        <th className="p-1.5 text-right">נמכר</th>
                        <th className="p-1.5 text-right">מחיר</th>
                        <th className="p-1.5"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {g.members.map(m => {
                        const odd = (g.kind === "weight") !== !!m.weighted;
                        return (
                          <tr key={m.scope + m.code} className={"border-t border-slate-100 " + (odd ? "bg-amber-50" : "")}>
                            <td className="p-1.5 whitespace-nowrap">{m.chain_name}</td>
                            <td className="p-1.5">{m.name}{m.manual && <span className="mr-1 rounded bg-teal-50 px-1.5 text-[11px] text-teal-800">נקבע ידנית</span>}</td>
                            <td className="p-1.5 text-slate-500" dir="ltr">{m.item_code}</td>
                            <td className="p-1.5 whitespace-nowrap">{sold(m)}</td>
                            <td className="p-1.5 whitespace-nowrap">{priceRange(m)}</td>
                            <td className="p-1.5 whitespace-nowrap text-left">
                              {g.other && (
                                <button disabled={!!busy} onClick={() => act("m" + g.group_id, "merge_set", { items: [itemOf(m)], group: g.other.group_id },
                                  `"${m.name}" הועבר לאיחוד ${g.other.kind === "weight" ? "לפי משקל" : "לפי יחידה"}.`)}
                                  className="ml-2 text-xs text-teal-700 underline disabled:opacity-40">
                                  העבר ל{g.other.kind === "weight" ? "משקל" : "יחידה"}
                                </button>
                              )}
                              {m.manual && (
                                <button disabled={!!busy} title="החזר להחלטה האוטומטית" onClick={() => act("m" + g.group_id, "merge_reset", { items: [itemOf(m)] }, "הוחזר להחלטה האוטומטית.")}
                                  className="ml-2 inline-flex items-center text-xs text-slate-500 disabled:opacity-40"><RotateCcw size={13} /></button>
                              )}
                              <button disabled={!!busy} onClick={() => act("m" + g.group_id, "merge_set", { items: [itemOf(m)], group: null }, `"${m.name}" הוצא מהאיחוד ויוצג בכרטיס נפרד.`)}
                                className="inline-flex items-center gap-0.5 rounded-lg border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50 disabled:opacity-40">
                                <X size={13} />הוצא
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {!g.members.length && <tr><td colSpan={6} className="p-2 text-slate-400">אין מוצרים באיחוד. הוסיפו מוצר.</td></tr>}
                    </tbody>
                  </table>
                </div>

                {adding === g.group_id
                  ? <AddPanel merge={g} busy={!!busy} onClose={() => setAdding(null)}
                      onAdd={m => act("m" + g.group_id, "merge_set", { items: [itemOf(m)], group: g.group_id }, `"${m.name}" נוסף לאיחוד.`)} />
                  : <button onClick={() => setAdding(g.group_id)} className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-teal-700">
                      <Plus size={15} />הוסף מוצר לאיחוד
                    </button>}
              </section>
            );
          })}
          {loading && <div className="flex justify-center items-center gap-2 p-6"><Loader2 className="animate-spin" />טוען…</div>}
          {!loading && !data.merges.length && <p className="p-6 text-center text-slate-500">לא נמצאו איחודים.</p>}
        </div>

        <div className="flex items-center justify-between mt-4 text-sm">
          <span className="text-slate-600">{data.total.toLocaleString("he-IL")} איחודים · עמוד {page} מתוך {pages}</span>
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

// Search the chains' own products and add one to this merge; a product in another merge moves here.
function AddPanel({ merge, busy, onAdd, onClose }) {
  const [typed, setTyped] = useState(merge.title || "");
  const [found, setFound] = useState(null);
  const [loading, setLoading] = useState(false);
  async function search(e) {
    e?.preventDefault();
    if (typed.trim().length < 2) return;
    setLoading(true);
    try { setFound(await call("merge_candidates", { query: typed.trim() }) || []); }
    catch { setFound([]); }
    finally { setLoading(false); }
  }
  useEffect(() => { search(); }, []);
  const here = new Set(merge.members.map(m => m.scope + m.code));
  return (
    <div className="mt-3 rounded-lg border border-teal-100 bg-teal-50/50 p-3">
      <form onSubmit={search} className="flex flex-wrap gap-2">
        <input value={typed} onChange={e => setTyped(e.target.value)} placeholder="שם המוצר ברשתות"
          className="min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white p-2" />
        <button className="rounded-lg bg-teal-600 text-white px-4 py-2 font-bold">חיפוש</button>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 bg-white px-3 py-2">סגור</button>
      </form>
      {loading && <div className="p-3"><Loader2 className="animate-spin" /></div>}
      {!loading && found && (
        <ul className="mt-2 max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-white text-sm">
          {found.filter(m => !here.has(m.scope + m.code)).map(m => (
            <li key={m.scope + m.code} className="flex flex-wrap items-center gap-2 p-2">
              <span className="min-w-[90px] text-slate-600">{m.chain_name}</span>
              <span className="flex-1 font-medium">{m.name}</span>
              <span className="text-xs text-slate-500">{sold(m)} · {priceRange(m)}</span>
              {m.group_id && <span className="rounded bg-amber-50 px-1.5 text-[11px] text-amber-800">באיחוד אחר — יועבר לכאן</span>}
              <button disabled={busy} onClick={() => onAdd(m)} className="inline-flex items-center gap-0.5 rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-bold text-white disabled:opacity-40">
                <Plus size={13} />הוסף
              </button>
            </li>
          ))}
          {!found.filter(m => !here.has(m.scope + m.code)).length && <li className="p-3 text-slate-500">לא נמצאו מוצרים נוספים.</li>}
        </ul>
      )}
    </div>
  );
}
