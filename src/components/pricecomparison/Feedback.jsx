import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MessageCircle, X, Loader2, CheckCircle2, FlaskConical } from "lucide-react";
import { base44 } from "@/api/base44Client";

// Visitor feedback for the price pages: a banner, a floating button and a "report an error" link on each card
// all open the same short form. The page and what the visitor was looking at are attached automatically.
const EVENT = "price-feedback:open";
const BANNER_KEY = "priceFeedbackBannerClosed";

export function openFeedback(options = {}) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: options }));
}

export function FeedbackBanner() {
  const [closed, setClosed] = useState(() => { try { return localStorage.getItem(BANNER_KEY) === "1"; } catch { return false; } });
  if (closed) return null;
  return (
    <div dir="rtl" className="mt-4 flex items-center gap-2 rounded-2xl border border-[#F5D58A] bg-[#FFF8E6] px-4 py-2.5 text-sm text-[#5C4300]">
      <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        <b>העמוד חדש ובהרצה.</b> יש לכם רעיון לשיפור, הערה או טעות שמצאתם?{" "}
        <button type="button" onClick={() => openFeedback()} className="font-bold text-[#0B6F62] underline underline-offset-2">ספרו לנו</button>
      </p>
      <button type="button" aria-label="סגירת ההודעה" onClick={() => { setClosed(true); try { localStorage.setItem(BANNER_KEY, "1"); } catch { /* storage unavailable */ } }}
        className="shrink-0 rounded-full p-1 text-[#8A6A1F] hover:bg-[#FCEBC0]"><X className="h-4 w-4" /></button>
    </div>
  );
}

const KINDS = [["idea", "רעיון לשיפור"], ["error", "טעות במחיר או במוצר"], ["other", "אחר"]];

// Put once on a page: the floating button plus the form. getContext() returns a short text of what is on screen.
export function FeedbackHost({ page, getContext }) {
  const [open, setOpen] = useState(null);
  const contextRef = useRef(getContext);
  contextRef.current = getContext;

  useEffect(() => {
    const show = e => setOpen({ kind: e.detail?.product ? "error" : "idea", product: e.detail?.product || null });
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);

  return (
    <>
      <button type="button" onClick={() => openFeedback()}
        className="fixed bottom-4 left-4 z-40 flex items-center gap-1.5 rounded-full bg-[#0E2A2F] px-4 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-[#12474B]">
        <MessageCircle className="h-4 w-4" aria-hidden="true" /> משוב
      </button>
      {open && <FeedbackDialog initial={open} page={page} context={contextRef.current?.() || ""} onClose={() => setOpen(null)} />}
    </>
  );
}

function FeedbackDialog({ initial, page, context, onClose }) {
  const [kind, setKind] = useState(initial.kind);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState("form"); // form | sending | done | error
  const product = initial.product;
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const esc = e => { if (e.key === "Escape") close.current(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, []);

  async function send(e) {
    e.preventDefault();
    if (message.trim().length < 2) return;
    setState("sending");
    try {
      const res = await base44.functions.invoke("submitPriceFeedback", {
        kind, message, sender_name: name, sender_email: email, page,
        context, product_id: product?.product_id != null ? String(product.product_id) : "",
        product_name: product?.product_name || "", product_barcode: product?.barcode || ""
      });
      if (res?.data?.error) throw new Error(res.data.error);
      setState("done");
    } catch {
      setState("error");
    }
  }

  const field = "w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2DD4BF]";
  return createPortal(
    <div dir="rtl" className="fixed inset-0 z-[1200] flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label="משוב" className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-black text-[#0E2A2F]">{product ? "דיווח על טעות" : "ספרו לנו"}</h2>
          <button type="button" onClick={onClose} aria-label="סגירה" className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        {state === "done" ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto mb-2 h-10 w-10 text-[#0B7F70]" />
            <p className="font-bold text-slate-800">תודה! המשוב התקבל.</p>
            <p className="mt-1 text-sm text-slate-500">אנחנו קוראים כל משוב ומשתמשים בו כדי לשפר את העמוד.</p>
            <button type="button" onClick={onClose} className="mt-4 min-h-10 rounded-xl bg-[#0B7F70] px-6 font-bold text-white">סגירה</button>
          </div>
        ) : (
          <form onSubmit={send} className="space-y-3">
            {product && (
              <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">מוצר: <b>{product.product_name}</b>{product.barcode ? ` · ${product.barcode}` : ""}</p>
            )}
            <div className="flex flex-wrap gap-2">
              {KINDS.map(([value, label]) => (
                <button key={value} type="button" onClick={() => setKind(value)}
                  className={"rounded-full px-3 py-1.5 text-sm font-semibold " + (kind === value ? "bg-[#0B7F70] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200")}>{label}</button>
              ))}
            </div>
            <textarea value={message} onChange={e => setMessage(e.target.value)} required minLength={2} maxLength={4000} rows={5} autoFocus
              placeholder={kind === "error" ? "מה לא נכון? למשל: המחיר בסניף היה שונה, התמונה לא מתאימה למוצר..." : "כתבו כאן את הרעיון או ההערה"} className={field} />
            <div className="grid grid-cols-2 gap-2">
              <input value={name} onChange={e => setName(e.target.value)} maxLength={120} placeholder="שם (לא חובה)" className={field} />
              <input value={email} onChange={e => setEmail(e.target.value)} type="email" maxLength={200} placeholder="מייל לתשובה (לא חובה)" className={field} dir="ltr" />
            </div>
            {state === "error" && <p className="text-sm text-red-600">לא הצלחנו לשלוח כרגע. נסו שוב בעוד רגע.</p>}
            <button type="submit" disabled={state === "sending" || message.trim().length < 2}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B7F70] font-bold text-white hover:bg-[#096B5F] disabled:opacity-60">
              {state === "sending" && <Loader2 className="h-4 w-4 animate-spin" />} שליחה
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body);
}
