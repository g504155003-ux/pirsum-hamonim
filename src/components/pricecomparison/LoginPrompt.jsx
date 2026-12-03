import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { LogIn, ListChecks, X } from "lucide-react";
import { base44 } from "@/api/base44Client";

// Shown when a visitor who is not signed in tries to add a product to the shopping list.
export default function LoginPrompt({ onClose }) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const esc = e => { if (e.key === "Escape") close.current(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, []);

  return createPortal(
    <div dir="rtl" className="fixed inset-0 z-[1250] flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label="התחברות לרשימת קניות" className="relative w-full max-w-sm rounded-t-3xl bg-white p-6 text-center shadow-2xl sm:rounded-3xl">
        <button type="button" onClick={onClose} aria-label="סגירה" className="absolute left-3 top-3 rounded-full p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#E6F6F3] text-[#0B7F70]"><ListChecks className="h-7 w-7" /></span>
        <h2 className="text-lg font-black text-[#0E2A2F]">כדי לבנות רשימת קניות, צריך להתחבר</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          השוואת המחירים פתוחה לכולם. רשימת הקניות נשמרת בחשבון שלכם, ומאפשרת למצוא את הרשת והסניף הזולים ביותר לכל הסל, לפצל קנייה ולהוריד את הרשימה כ־PDF.
        </p>
        <button type="button" onClick={() => base44.auth.redirectToLogin(window.location.href)}
          className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B7F70] font-bold text-white hover:bg-[#096B5F]">
          <LogIn className="h-4 w-4" /> התחברות
        </button>
        <button type="button" onClick={onClose} className="mt-2 min-h-10 w-full rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-50">אולי אחר כך</button>
      </div>
    </div>,
    document.body);
}
