import { useState, useEffect, useRef } from "react";
import { Search, Loader2, ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { searchGroceryPrices } from "@/functions/searchGroceryPrices";

/**
 * שדה חיפוש עם autocomplete:
 * - מ-3 תווים מתחיל לחפש (debounce 300ms)
 * - תואם גם לתחילת מילה וגם לאמצע מילה (substring match)
 * - מציג עד 8 הצעות
 */
export default function SearchAutocomplete({ value, onChange, onSelect, subChain, placeholder }) {
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSugg, setLoadingSugg] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);
  const debounceRef = useRef(null);
  const lastQueryRef = useRef("");

  // סגירה בלחיצה מחוץ לקופסה
  useEffect(() => {
    const handleClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // debounce — חיפוש הצעות מ-3 תווים
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = value.trim();

    if (trimmed.length < 3) {
      setSuggestions([]);
      setShowSuggestions(false);
      setLoadingSugg(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      lastQueryRef.current = trimmed;
      setLoadingSugg(true);
      const payload = { query: trimmed, ...(subChain !== "all" && { sub_chain: subChain }) };
      const res = await searchGroceryPrices(payload).catch(() => null);

      // אם המשתמש המשיך להקליד והשאילתה התעדכנה — מתעלמים מתוצאה ישנה
      if (lastQueryRef.current !== trimmed) return;

      const results = res?.data?.results || [];
      // התאמה לפי מילים — כל מילה חייבת להופיע בשם המוצר, ללא תלות בסדר או במרחק ביניהן
      const tokens = trimmed.toLowerCase().split(/\s+/).filter(t => t.length > 0);
      const filtered = results.filter(p => {
        if (!p.product_name) return false;
        const name = p.product_name.toLowerCase();
        return tokens.every(t => name.includes(t));
      });
      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
      setActiveIndex(-1);
      setLoadingSugg(false);
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [value, subChain]);

  const handleSelect = (item) => {
    onChange(item.product_name);
    setShowSuggestions(false);
    setSuggestions([]);
    onSelect?.(item);
  };

  const handleKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex(i => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(i => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  // הדגשת כל אחת מהמילים המתאימות בשם המוצר (ללא תלות בסדר/מרחק)
  const highlightMatch = (text, q) => {
    if (!text || !q) return text;
    const tokens = q.toLowerCase().split(/\s+/).filter(t => t.length > 0);
    if (tokens.length === 0) return text;
    // יוצרים regex שמתאים לכל אחת מהמילים (escape לתווים מיוחדים)
    const escaped = tokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const regex = new RegExp(`(${escaped.join("|")})`, "gi");
    const parts = text.split(regex);
    return (
      <>
        {parts.map((part, i) =>
          regex.test(part) && tokens.includes(part.toLowerCase()) ? (
            <span key={i} className="bg-yellow-200 text-slate-900 font-bold">{part}</span>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </>
    );
  };

  return (
    <div ref={containerRef} className="relative flex-1">
      <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
      <Input
        value={value}
        onChange={e => onChange(e.target.value)}
        onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="pr-10 pl-10 h-12 text-base bg-white text-slate-900 border-0 rounded-xl shadow-md"
        dir="rtl"
        autoComplete="off"
      />
      {loadingSugg ? (
        <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 animate-spin" />
      ) : (
        <button
          type="button"
          onClick={() => {
            if (suggestions.length > 0) setShowSuggestions(s => !s);
          }}
          disabled={suggestions.length === 0}
          aria-label="הצג את כל ההצעות"
          className={`absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-all ${
            suggestions.length === 0
              ? "text-slate-300 cursor-not-allowed"
              : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          }`}
        >
          <ChevronDown className={`w-5 h-5 transition-transform ${showSuggestions ? "rotate-180" : ""}`} />
        </button>
      )}

      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute top-full mt-1 right-0 left-0 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden flex flex-col max-h-96">
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 text-xs text-slate-600 font-medium flex items-center justify-between sticky top-0">
            <span>נמצאו <strong className="text-slate-900">{suggestions.length}</strong> מוצרים</span>
            <span className="text-slate-400">גלול לצפייה בכולם</span>
          </div>
          <div className="overflow-y-auto">
          {suggestions.map((item, idx) => (
            <button
              key={item.barcode}
              type="button"
              onMouseDown={(e) => { e.preventDefault(); handleSelect(item); }}
              onMouseEnter={() => setActiveIndex(idx)}
              className={`w-full text-right px-4 py-2.5 transition-colors flex items-center justify-between gap-3 border-b border-slate-50 last:border-0 ${
                activeIndex === idx ? "bg-red-50" : "hover:bg-slate-50"
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm text-slate-800 truncate">
                  {highlightMatch(item.product_name, value.trim())}
                </p>
                <p className="text-xs text-slate-400">ברקוד: {item.barcode}</p>
              </div>
              {item.min_price != null && (
                <span className="text-sm font-bold text-green-600 shrink-0">
                  מ-{item.min_price.toFixed(2)} ₪
                </span>
              )}
            </button>
          ))}
          </div>
        </div>
      )}
    </div>
  );
}