import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { calculateCheapestBasket } from "@/functions/calculateCheapestBasket";
import { ShoppingCart, Trash2, Plus, Minus, Calculator, Store, LogIn, ArrowRight, Trophy, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SUB_CHAIN_COLORS } from "@/components/pricecomparison/subChainColors";
import { Link } from "react-router-dom";

const STORAGE_KEY = "groceryShoppingList";

export function getShoppingList() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
}

export function addToShoppingList(item) {
  const list = getShoppingList();
  if (!list.find(i => i.barcode === item.barcode)) {
    list.push({ ...item, qty: 1 });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }
}

export function getShoppingListCount() {
  return getShoppingList().length;
}

export default function ShoppingList() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [items, setItems] = useState([]);
  const [calculating, setCalculating] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    base44.auth.me()
      .then(u => { setUser(u); setAuthChecked(true); })
      .catch(() => { setAuthChecked(true); });
    setItems(getShoppingList());
  }, []);

  const saveList = (newItems) => {
    setItems(newItems);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newItems));
    setResults(null);
  };

  const updateQty = (barcode, delta) => {
    const updated = items.map(i =>
      i.barcode === barcode ? { ...i, qty: Math.max(1, (i.qty || 1) + delta) } : i
    );
    saveList(updated);
  };

  const removeItem = (barcode) => {
    saveList(items.filter(i => i.barcode !== barcode));
  };

  const handleCalculate = async () => {
    if (items.length === 0) return;
    setCalculating(true);
    setError(null);
    setResults(null);

    // הרחב ברקודים לפי כמות
    const barcodes = items.flatMap(i => Array(i.qty || 1).fill(i.barcode));
    const uniqueBarcodes = [...new Set(items.map(i => i.barcode))];

    const res = await calculateCheapestBasket({ barcodes: uniqueBarcodes });
    if (res.data?.results) {
      // חשב סה"כ אמיתי עם כמויות
      const resultsWithQty = res.data.results.map(branch => ({
        ...branch,
        total: items.reduce((sum, item) => {
          const price = branch.prices_per_item[item.barcode] || 0;
          return sum + price * (item.qty || 1);
        }, 0),
        prices_per_item: branch.prices_per_item
      })).sort((a, b) => a.total - b.total);

      setResults({ ...res.data, results: resultsWithQty });
    } else {
      setError(res.data?.error || "שגיאה בחישוב");
    }
    setCalculating(false);
  };

  if (!authChecked) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-red-500" />
      </div>
    );
  }

  if (!user) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-6 p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-10 text-center max-w-sm w-full">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShoppingCart className="w-8 h-8 text-red-400" />
          </div>
          <h2 className="text-xl font-black text-slate-800 mb-2">רשימת קניות חכמה</h2>
          <p className="text-slate-500 mb-6">כדי לשמור רשימת קניות ולמצוא את הסניף הזול ביותר, יש להתחבר קודם.</p>
          <Button
            onClick={() => base44.auth.redirectToLogin(window.location.href)}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold"
          >
            <LogIn className="w-4 h-4 ml-2" />
            התחברות
          </Button>
        </div>
      </div>
    );
  }

  const cheapest = results?.results?.[0];
  const savings = results?.results?.length > 1
    ? results.results[results.results.length - 1].total - cheapest.total
    : null;

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-gradient-to-l from-red-700 to-red-600 text-white">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-1">
            <Link to="/PriceComparison" className="text-white/70 hover:text-white transition-colors">
              <ArrowRight className="w-5 h-5" />
            </Link>
            <ShoppingCart className="w-6 h-6" />
            <h1 className="text-xl font-black">רשימת קניות</h1>
          </div>
          <p className="text-red-100 text-sm mr-11">מצא את הסניף הזול ביותר עבור כל הפריטים</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">

        {/* רשימה ריקה */}
        {items.length === 0 && (
          <div className="text-center py-16">
            <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-600 mb-1">הרשימה ריקה</h3>
            <p className="text-slate-400 mb-4">חפש מוצרים בדף השוואת המחירים והוסף אותם לרשימה</p>
            <Link to="/PriceComparison">
              <Button className="bg-red-600 hover:bg-red-700 text-white">
                עבור לחיפוש מחירים
              </Button>
            </Link>
          </div>
        )}

        {/* פריטי הרשימה */}
        {items.length > 0 && (
          <>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-50 flex items-center justify-between">
                <h2 className="font-bold text-slate-800">{items.length} מוצרים ברשימה</h2>
                <button
                  onClick={() => saveList([])}
                  className="text-xs text-red-400 hover:text-red-600 transition-colors"
                >
                  נקה הכל
                </button>
              </div>
              <div className="divide-y divide-slate-50">
                {items.map(item => (
                  <div key={item.barcode} className="px-4 py-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-800 text-sm leading-tight">{item.product_name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">ברקוד: {item.barcode}</p>
                    </div>
                    {/* כמות */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => updateQty(item.barcode, -1)}
                        className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors"
                      >
                        <Minus className="w-3 h-3 text-slate-600" />
                      </button>
                      <span className="w-6 text-center text-sm font-bold text-slate-800">{item.qty || 1}</span>
                      <button
                        onClick={() => updateQty(item.barcode, 1)}
                        className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors"
                      >
                        <Plus className="w-3 h-3 text-slate-600" />
                      </button>
                    </div>
                    <button
                      onClick={() => removeItem(item.barcode)}
                      className="text-slate-300 hover:text-red-400 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* כפתור חישוב */}
            <Button
              onClick={handleCalculate}
              disabled={calculating}
              className="w-full h-12 bg-red-600 hover:bg-red-700 text-white font-black text-base rounded-xl"
            >
              {calculating ? (
                <><Loader2 className="w-5 h-5 animate-spin ml-2" /> מחשב...</>
              ) : (
                <><Calculator className="w-5 h-5 ml-2" /> מצא את הסניף הכי זול לסל המלא</>
              )}
            </Button>

            {error && (
              <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {/* תוצאות */}
            {results && (
              <div className="space-y-3">
                {results.message && (
                  <div className="text-center py-6 text-slate-500">{results.message}</div>
                )}
                {results.results?.length > 0 && (
                  <>
                    <div className="flex items-center justify-between">
                      <h2 className="font-black text-slate-800 text-lg">תוצאות השוואה</h2>
                      <span className="text-xs text-slate-400">
                        נבדקו {results.total_branches_checked} סניפים
                      </span>
                    </div>

                    {savings != null && savings > 0.5 && (
                      <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-center">
                        <p className="text-green-700 font-bold">
                          💰 חיסכון עד <strong>{savings.toFixed(2)} ₪</strong> בין הסניף הזול לייקר
                        </p>
                      </div>
                    )}

                    {results.results.map((branch, idx) => (
                      <div
                        key={branch.branch_id}
                        className={`bg-white rounded-xl border shadow-sm overflow-hidden ${
                          idx === 0 ? 'border-green-200' : 'border-slate-100'
                        }`}
                      >
                        <div className={`px-4 py-3 flex items-center justify-between ${
                          idx === 0 ? 'bg-green-50 border-b border-green-100' : 'border-b border-slate-50'
                        }`}>
                          <div className="flex items-center gap-2">
                            {idx === 0 && <Trophy className="w-4 h-4 text-green-500" />}
                            <div>
                              <p className="font-bold text-slate-800">{branch.branch_name}</p>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                {branch.city && <span className="text-xs text-slate-400">{branch.city}</span>}
                                <Badge
                                  variant="outline"
                                  className={`text-xs px-1.5 py-0 border ${SUB_CHAIN_COLORS[branch.sub_chain] || "bg-slate-100 text-slate-600"}`}
                                >
                                  {branch.sub_chain}
                                </Badge>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`text-xl font-black ${idx === 0 ? 'text-green-600' : 'text-slate-800'}`}>
                              {branch.total.toFixed(2)} ₪
                            </div>
                            {idx === 0 && <div className="text-xs text-green-500 font-bold">הכי זול! 🏆</div>}
                          </div>
                        </div>

                        {/* פירוט מחירים */}
                        <div className="px-4 py-2 space-y-1">
                          {items.map(item => (
                            <div key={item.barcode} className="flex items-center justify-between text-sm py-0.5">
                              <span className="text-slate-600 text-xs truncate flex-1 ml-2">{item.product_name}</span>
                              <span className="text-slate-500 text-xs shrink-0">
                                ×{item.qty || 1} ×{" "}
                                {branch.prices_per_item[item.barcode]?.toFixed(2) ?? "—"} ₪
                                {" "}= {((branch.prices_per_item[item.barcode] || 0) * (item.qty || 1)).toFixed(2)} ₪
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}