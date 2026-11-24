import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, ArrowRight, Check, RotateCcw, Mail } from "lucide-react";
import { base44 } from "@/api/base44Client";

const KIND = { idea: "רעיון לשיפור", error: "טעות במחיר או במוצר", other: "אחר" };
const KIND_CLASS = { idea: "bg-sky-100 text-sky-800", error: "bg-red-100 text-red-700", other: "bg-slate-100 text-slate-700" };
const when = v => v ? new Date(v).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" }) : "";

// Admin screen: feedback sent from the price comparison and shopping list pages.
export default function AdminPriceFeedback() {
  const [access, setAccess] = useState("checking");
  const [status, setStatus] = useState("new");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState("");

  useEffect(() => {
    base44.auth.me().then(u => setAccess(u?.role === "admin" ? "admin" : "forbidden")).catch(() => setAccess("forbidden"));
  }, []);

  useEffect(() => {
    if (access !== "admin") return;
    setLoading(true);
    base44.entities.PriceFeedback.filter(status ? { status } : {}, "-created_date", 200)
      .then(setItems).catch(() => setItems([])).finally(() => setLoading(false));
  }, [access, status]);

  async function mark(item, next) {
    setBusy(item.id);
    try {
      await base44.entities.PriceFeedback.update(item.id, { status: next, handled_date: next === "handled" ? new Date().toISOString() : null });
      setItems(list => status ? list.filter(i => i.id !== item.id) : list.map(i => i.id === item.id ? { ...i, status: next } : i));
    } finally { setBusy(""); }
  }

  if (access === "checking") return <div className="flex justify-center p-16"><Loader2 className="animate-spin" /></div>;
  if (access !== "admin") return <div dir="rtl" className="p-16 text-center text-slate-600">העמוד זמין למנהלי האתר בלבד.</div>;

  return (
    <div dir="rtl" className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link to="/AdminProductCategories" className="text-slate-500 hover:text-slate-800"><ArrowRight className="h-5 w-5" /></Link>
          <h1 className="text-2xl font-black text-slate-900">משובים על השוואת המחירים</h1>
        </div>
        <div className="flex gap-2">
          {[["new", "חדשים"], ["handled", "טופלו"], ["", "הכול"]].map(([value, label]) => (
            <button key={value} type="button" onClick={() => setStatus(value)}
              className={"rounded-lg px-3 py-1.5 text-sm font-bold " + (status === value ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}>{label}</button>
          ))}
        </div>
      </div>

      {loading && <div className="flex justify-center p-10"><Loader2 className="animate-spin" /></div>}
      {!loading && !items.length && <p className="p-10 text-center text-slate-500">אין משובים להצגה.</p>}
      <div className="space-y-3">
        {!loading && items.map(item => (
          <div key={item.id} className={"rounded-2xl border bg-white p-4 shadow-sm " + (item.status === "handled" ? "border-slate-100 opacity-70" : "border-slate-200")}>
            <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
              <span className={"rounded-full px-2 py-0.5 font-bold " + (KIND_CLASS[item.kind] || KIND_CLASS.other)}>{KIND[item.kind] || KIND.other}</span>
              <span className="text-slate-500">{when(item.created_date)}</span>
              {item.page && <span className="text-slate-500">· {item.page}</span>}
              {item.status === "handled" && <span className="rounded-full bg-green-100 px-2 py-0.5 font-bold text-green-700">טופל</span>}
            </div>
            {item.product_name && <p className="mb-1 text-sm text-slate-600">מוצר: <b>{item.product_name}</b>{item.product_barcode ? ` · ${item.product_barcode}` : ""}</p>}
            <p className="whitespace-pre-wrap text-slate-800">{item.message}</p>
            {item.context && <p className="mt-2 text-xs text-slate-500">הקשר: {item.context}</p>}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm text-slate-600">
                {item.sender_name && <span>{item.sender_name} </span>}
                {item.sender_email && <a href={`mailto:${item.sender_email}`} className="inline-flex items-center gap-1 text-teal-700 underline"><Mail className="h-3.5 w-3.5" />{item.sender_email}</a>}
              </div>
              {item.status === "handled"
                ? <button type="button" disabled={busy === item.id} onClick={() => mark(item, "new")} className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-bold text-slate-600 hover:bg-slate-200"><RotateCcw className="h-4 w-4" /> החזרה לחדשים</button>
                : <button type="button" disabled={busy === item.id} onClick={() => mark(item, "handled")} className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-teal-700"><Check className="h-4 w-4" /> סימון כטופל</button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
