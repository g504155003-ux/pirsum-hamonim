import { useState } from "react";
import { Loader2 } from "lucide-react";
import { priceRpc } from "./priceApi";

// Stores of one price group or one offer. Short lists arrive with the product;
// long ones are fetched only when the visitor opens them.
export default function StoreList({ count, stores, runId, setNo, setNo2 = null, brand = null, label }) {
  const [loaded, setLoaded] = useState(stores || null);
  const [state, setState] = useState("idle");
  async function open(event) {
    if (!event.target.open || loaded || state === "loading") return;
    setState("loading");
    try {
      const r = await priceRpc("price_v2_set_stores", { p_run: runId, p_set: setNo, p_set2: setNo2, p_brand: brand });
      setLoaded(r.stores || []);
      setState("idle");
    } catch {
      setState("error");
    }
  }
  return (
    <details className="mt-2" onToggle={open}>
      <summary className="cursor-pointer text-sm font-semibold text-red-700">
        {label || `רשימת ${count} הסניפים`}
      </summary>
      {state === "loading" && <p className="flex items-center gap-2 text-sm text-slate-500 mt-2"><Loader2 size={14} className="animate-spin" />טוען סניפים...</p>}
      {state === "error" && <p className="text-sm text-red-700 mt-2">לא הצלחנו לטעון את רשימת הסניפים. סגרו ופתחו שוב כדי לנסות.</p>}
      {loaded && (
        <ul className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-2 text-sm text-slate-700 max-h-64 overflow-y-auto">
          {loaded.map(s => (
            <li key={s.sub_chain_id + ":" + s.store_id}>
              {s.name}{s.city && !String(s.name).includes(s.city) ? " · " + s.city : ""}
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
