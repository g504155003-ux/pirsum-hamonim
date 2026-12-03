import { useState } from "react";
import { Loader2 } from "lucide-react";
import { priceRpc } from "./priceApi";

// Stores of one price group or one offer. Short lists arrive with the product;
// long ones are fetched only when the visitor opens them.
// parts: one offer published separately for several groups of stores, shown as one list.
export default function StoreList({ count, stores, runId, setNo, setNo2 = null, brand = null, chain = "", label, parts = null }) {
  const [loaded, setLoaded] = useState(stores || null);
  const [state, setState] = useState("idle");
  async function open(event) {
    if (!event.target.open || loaded || state === "loading") return;
    setState("loading");
    try {
      const list = parts || [{ stores: null, runId, setNo, setNo2 }];
      const results = await Promise.all(list.map(p => p.stores ? { stores: p.stores }
        : priceRpc("price_v2_set_stores", { p_run: p.runId, p_set: p.setNo, p_set2: p.setNo2 ?? null, p_brand: brand })));
      const seen = new Set();
      setLoaded(results.flatMap(r => r.stores || []).filter(s => {
        const k = s.sub_chain_id + ":" + s.store_id;
        if (seen.has(k)) return false;
        seen.add(k); return true;
      }));
      setState("idle");
    } catch {
      setState("error");
    }
  }
  return (
    <details className="mt-2" onToggle={open}>
      <summary className="cursor-pointer text-sm font-semibold text-[#11457a]">
        {label || `רשימת ${count} הסניפים`}
      </summary>
      {state === "loading" && <p className="flex items-center gap-2 text-sm text-slate-500 mt-2"><Loader2 size={14} className="animate-spin" />טוען סניפים...</p>}
      {state === "error" && <p className="text-sm text-[#11457a] mt-2">לא הצלחנו לטעון את רשימת הסניפים. סגרו ופתחו שוב כדי לנסות.</p>}
      {loaded && (
        <ul className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-2 text-sm text-slate-700 max-h-64 overflow-y-auto">
          {loaded.map(s => (
            <li key={s.sub_chain_id + ":" + s.store_id}>
              <details>
                <summary className="cursor-pointer">
                  {s.name}{s.city && !String(s.name).includes(s.city) ? " · " + s.city : ""}
                </summary>
                <div className="text-xs text-slate-600 mb-2 mr-4 space-y-0.5">
                  <p>{s.address || s.city ? `כתובת: ${[s.address, s.city].filter(Boolean).join(", ")}` : "הרשת לא פרסמה כתובת לסניף הזה"}</p>
                  <a className="underline text-[#11457a]" target="_blank" rel="noopener noreferrer"
                    href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([chain, s.name, s.address, s.city].filter(Boolean).join(" "))}>
                    טלפון, שעות פתיחה וניווט — בגוגל מפות
                  </a>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
