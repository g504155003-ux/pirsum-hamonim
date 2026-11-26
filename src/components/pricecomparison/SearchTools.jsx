import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Mic, ScanBarcode, X, ImageUp, Loader2 } from "lucide-react";

// Search by voice (the browser's own speech recognition, in Hebrew) and by scanning a barcode with the camera.

const Recognition = typeof window !== "undefined" ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

export function VoiceButton({ onText, onDone, className = "" }) {
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState("");
  const rec = useRef(null);
  useEffect(() => () => rec.current?.abort?.(), []);
  if (!Recognition) return null;   // browsers without speech recognition (e.g. Firefox) get no button

  function toggle() {
    if (listening) { rec.current?.stop(); return; }
    const r = new Recognition();
    r.lang = "he-IL"; r.interimResults = true; r.maxAlternatives = 1; r.continuous = false;
    let finalText = "";
    r.onresult = e => {
      const text = Array.from(e.results).map(x => x[0].transcript).join(" ").trim();
      onText(text);
      if (e.results[e.results.length - 1].isFinal) finalText = text;
    };
    r.onerror = e => {
      setNote(e.error === "not-allowed" || e.error === "service-not-allowed" ? "אין הרשאה למיקרופון" : e.error === "no-speech" ? "לא נשמע דיבור, נסו שוב" : "");
    };
    r.onend = () => { setListening(false); rec.current = null; if (finalText) onDone(finalText); };
    rec.current = r;
    setNote(""); setListening(true);
    try { r.start(); } catch { setListening(false); }
  }

  return (
    <span className="relative inline-flex">
      <button type="button" onClick={toggle} aria-label={listening ? "עצירת ההקלטה" : "חיפוש בקול"} title={listening ? "עצירת ההקלטה" : "חיפוש בקול"}
        className={"flex h-10 w-10 items-center justify-center rounded-xl transition-colors " +
          (listening ? "animate-pulse bg-red-600 text-white" : "text-slate-500 hover:bg-slate-100 hover:text-[#0B6F62]") + " " + className}>
        <Mic className="h-5 w-5" aria-hidden="true" />
      </button>
      {(listening || note) && (
        <span className="pointer-events-none absolute top-full left-1/2 z-20 mt-1 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2 py-1 text-[11px] text-white">
          {listening ? "מקשיב… דברו עכשיו" : note}
        </span>
      )}
    </span>
  );
}

export function ScanButton({ onCode, className = "" }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="סריקת ברקוד" title="סריקת ברקוד"
        className={"flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B6F62] " + className}>
        <ScanBarcode className="h-5 w-5" aria-hidden="true" />
      </button>
      {open && <Scanner onClose={() => setOpen(false)} onCode={code => { setOpen(false); onCode(code); }} />}
    </>
  );
}

async function makeReader() {
  const [{ BrowserMultiFormatReader }, { DecodeHintType, BarcodeFormat }] = await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128]);
  return new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120 });
}
const clean = text => String(text || "").replace(/\D/g, "");

function Scanner({ onClose, onCode }) {
  const video = useRef(null);
  const controls = useRef(null);
  const done = useRef(false);
  const [state, setState] = useState("starting");   // starting | scanning | nocamera | reading | unreadable
  const close = useRef(onClose); close.current = onClose;
  const found = useRef(onCode); found.current = onCode;

  function finish(code) {
    if (done.current || !code) return;
    done.current = true;
    controls.current?.stop();
    try { navigator.vibrate?.(80); } catch { /* not supported */ }
    found.current(code);
  }

  useEffect(() => {
    let cancelled = false;
    const esc = e => { if (e.key === "Escape") close.current(); };
    document.addEventListener("keydown", esc);
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { setState("nocamera"); return; }
      try {
        const reader = await makeReader();
        if (cancelled) return;
        controls.current = await reader.decodeFromConstraints(
          { audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } },
          video.current,
          result => { if (result) finish(clean(result.getText())); });
        if (cancelled) controls.current.stop(); else setState("scanning");
      } catch {
        if (!cancelled) setState("nocamera");
      }
    })();
    return () => { cancelled = true; document.removeEventListener("keydown", esc); controls.current?.stop(); };
  }, []);

  async function fromImage(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setState("reading");
    const url = URL.createObjectURL(file);
    try {
      const reader = await makeReader();
      const result = await reader.decodeFromImageUrl(url);
      finish(clean(result.getText()));
    } catch {
      setState("unreadable");
    } finally { URL.revokeObjectURL(url); }
  }

  return createPortal(
    <div dir="rtl" className="fixed inset-0 z-[1300] flex flex-col bg-black text-white" role="dialog" aria-modal="true" aria-label="סריקת ברקוד">
      <div className="flex items-center justify-between px-4 py-3">
        <h2 className="text-lg font-bold">סריקת ברקוד</h2>
        <button type="button" onClick={onClose} aria-label="סגירה" className="rounded-full p-2 hover:bg-white/10"><X className="h-6 w-6" /></button>
      </div>
      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        <video ref={video} playsInline muted className="h-full w-full object-cover" />
        {state === "scanning" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative h-40 w-[80%] max-w-md rounded-2xl border-4 border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,.45)]">
              <div className="absolute inset-x-3 top-1/2 h-0.5 animate-pulse bg-red-500" />
            </div>
          </div>
        )}
        {state === "starting" && <p className="absolute flex items-center gap-2"><Loader2 className="animate-spin" /> פותח מצלמה…</p>}
        {state === "reading" && <p className="absolute flex items-center gap-2 rounded-xl bg-black/70 px-4 py-2"><Loader2 className="animate-spin" /> קורא את התמונה…</p>}
        {(state === "nocamera" || state === "unreadable") && (
          <p className="absolute mx-6 rounded-xl bg-black/70 px-4 py-3 text-center">
            {state === "nocamera" ? "לא הצלחנו לפתוח מצלמה. אפשר לאשר גישה למצלמה בדפדפן, או להעלות תמונה של הברקוד." : "לא זיהינו ברקוד בתמונה. נסו תמונה חדה וקרובה יותר."}
          </p>
        )}
      </div>
      <div className="space-y-2 px-4 py-4 text-center">
        {state === "scanning" && <p className="text-sm text-white/80">כוונו את הברקוד למסגרת. הסריקה מתבצעת לבד.</p>}
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-white/15 px-5 font-bold hover:bg-white/25">
          <ImageUp className="h-5 w-5" aria-hidden="true" /> העלאת תמונה של ברקוד
          <input type="file" accept="image/*" onChange={fromImage} className="hidden" />
        </label>
      </div>
    </div>,
    document.body);
}
