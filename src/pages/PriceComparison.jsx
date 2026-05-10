import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Search, ShoppingCart, Tag, TrendingDown, Store, RefreshCw, ChevronDown, ChevronUp, Loader2, AlertCircle, Plus, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { addToShoppingList, getShoppingList } from "./ShoppingList";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { searchGroceryPrices } from "@/functions/searchGroceryPrices";
import { getActivePromos } from "@/functions/getActivePromos";
import { getShufersalBranches } from "@/functions/getShufersalBranches";
import BranchProductsModal from "@/components/pricecomparison/BranchProductsModal";
import SearchAutocomplete from "@/components/pricecomparison/SearchAutocomplete";
import SubChainPriceGroup from "@/components/pricecomparison/SubChainPriceGroup";
import { SUB_CHAIN_COLORS } from "@/components/pricecomparison/subChainColors";

// קיבוץ תוצאות מחיר לפי תת-רשת — המחיר זהה לכל הסניפים בתוך תת-רשת
function groupPricesBySubChain(prices) {
  const map = new Map();
  for (const p of prices) {
    const key = p.sub_chain || "אחר";
    if (!map.has(key)) {
      map.set(key, {
        sub_chain: key,
        price: p.price,
        unit_price: p.unit_price,
        promos: p.promos || [],
        branches: []
      });
    }
    const g = map.get(key);
    g.branches.push({
      branch_id: p.branch_id,
      branch_name: p.branch_name,
      city: p.city
    });
    // מאחדים מבצעים מכל הסניפים (ייחודיים לפי תיאור)
    if (p.promos && p.promos.length > 0) {
      const seen = new Set(g.promos.map(x => x.description));
      for (const promo of p.promos) {
        if (!seen.has(promo.description)) {
          g.promos.push(promo);
          seen.add(promo.description);
        }
      }
    }
  }
  // מיון סניפים לפי שם בתוך כל קבוצה
  const groups = Array.from(map.values());
  for (const g of groups) {
    g.branches.sort((a, b) => (a.branch_name || "").localeCompare(b.branch_name || "", "he"));
  }
  // מיון קבוצות מהזול ליקר
  groups.sort((a, b) => a.price - b.price);
  return groups;
}

const DEFAULT_SUB_CHAIN_OPTION = { value: "all", label: "כל תתי-הרשתות" };

function PromoTag({ promo }) {
  return (
    <div className="flex items-start gap-1.5 bg-orange-50 border border-orange-200 rounded-lg px-2 py-1 mt-1">
      <Tag className="w-3 h-3 text-orange-500 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs font-semibold text-orange-700 leading-tight">{promo.description}</p>
        <div className="flex gap-2 mt-0.5 flex-wrap">
          {promo.min_qty > 1 && (
            <span className="text-xs text-orange-500">כמות מינ׳: {promo.min_qty}</span>
          )}
          {promo.promo_price > 0 && (
            <span className="text-xs text-orange-600 font-bold">{promo.promo_price.toFixed(2)} ₪</span>
          )}
          {promo.end_date && (
            <span className="text-xs text-slate-400">עד {new Date(promo.end_date).toLocaleDateString('he-IL')}</span>
          )}
        </div>
      </div>
    </div>
  );
}

function PriceCard({ priceEntry, isMin, rank }) {
  const hasPromos = priceEntry.promos && priceEntry.promos.length > 0;

  return (
    <div className={`relative p-3 rounded-xl border transition-all ${
      isMin
        ? "bg-green-50 border-green-200 shadow-sm"
        : hasPromos
          ? "bg-orange-50/30 border-orange-100"
          : "bg-white border-slate-100 hover:border-slate-200"
    }`}>
      {isMin && (
        <div className="absolute -top-2 -right-2 bg-green-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
          הכי זול
        </div>
      )}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 flex-1 min-w-0">
          <span className="text-xs text-slate-400 mt-0.5 w-5 shrink-0">#{rank}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-800 truncate">{priceEntry.branch_name}</p>
            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
              {priceEntry.city && (
                <span className="text-xs text-slate-400">{priceEntry.city}</span>
              )}
              <Badge
                variant="outline"
                className={`text-xs px-1.5 py-0 border ${SUB_CHAIN_COLORS[priceEntry.sub_chain] || "bg-slate-100 text-slate-600"}`}
              >
                {priceEntry.sub_chain}
              </Badge>
              {hasPromos && (
                <Badge className="text-xs px-1.5 py-0 bg-orange-500 text-white border-0">
                  🏷️ {priceEntry.promos.length > 1 ? `${priceEntry.promos.length} מבצעים` : 'מבצע'}
                </Badge>
              )}
            </div>
          </div>
        </div>
        <div className="text-right shrink-0">
          <span className={`text-lg font-bold ${isMin ? "text-green-600" : "text-slate-800"}`}>
            {priceEntry.price.toFixed(2)} ₪
          </span>
          {priceEntry.unit_price > 0 && (
            <span className="text-xs text-slate-400 block">ל-100 גר': {priceEntry.unit_price.toFixed(2)} ₪</span>
          )}
        </div>
      </div>

      {/* מבצעים */}
      {hasPromos && (
        <div className="mt-1 space-y-1 mr-7">
          {priceEntry.promos.map((promo, i) => (
            <PromoTag key={i} promo={promo} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProductResult({ product, onAddToCart, inCart, onBranchClick }) {
  const savings = product.max_price - product.min_price;
  // קיבוץ לפי תת-רשת — המחיר זהה לכל הסניפים בתוך תת-רשת
  const groups = groupPricesBySubChain(product.prices || []);

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      {/* Product Header */}
      <div className="p-4 border-b border-slate-50">
      <div className="flex items-start justify-between gap-3">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="font-bold text-slate-900">{product.product_name}</h3>
        </div>
        <p className="text-xs text-slate-400 mt-1">ברקוד: {product.barcode}</p>
      </div>
      <div className="flex flex-col items-end gap-2 shrink-0">
        <button
          onClick={() => onAddToCart(product)}
          disabled={inCart}
          className={`flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-full font-bold transition-all border ${
            inCart
              ? 'bg-green-50 text-green-600 border-green-200 cursor-default'
              : 'bg-white text-red-600 border-red-200 hover:bg-red-50'
          }`}
        >
          {inCart ? <><Check className="w-3 h-3" /> ברשימה</> : <><Plus className="w-3 h-3" /> הוסף לרשימה</>}
        </button>
        <div className="text-xl font-black text-green-600">{product.min_price.toFixed(2)} ₪</div>
        <div className="text-xs text-slate-500">מינימום</div>
        {savings > 0.1 && (
          <div className="flex items-center gap-1 text-xs text-amber-600">
            <TrendingDown className="w-3 h-3" />
            <span>חסכון עד {savings.toFixed(2)} ₪</span>
          </div>
        )}
      </div>
      </div>
      </div>

      {/* רשימת רשתות — ממוין מהזול ליקר */}
      <div className="p-4 space-y-2">
        {groups.map((group, idx) => (
          <SubChainPriceGroup
            key={group.sub_chain}
            group={group}
            isMin={idx === 0}
            rank={idx + 1}
            onBranchClick={onBranchClick}
          />
        ))}
      </div>
    </div>
  );
}

export default function PriceComparison() {
  const [query, setQuery] = useState("");
  const [subChain, setSubChain] = useState("all");
  const [cartItems, setCartItems] = useState(() => getShoppingList().map(i => i.barcode));
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);
  const [dbStats, setDbStats] = useState(null);
  const [showPromos, setShowPromos] = useState(false);
  const [promos, setPromos] = useState([]);
  const [promosLoading, setPromosLoading] = useState(false);
  const [subChains, setSubChains] = useState([DEFAULT_SUB_CHAIN_OPTION]);
  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState(null);
  const [expandedSubChain, setExpandedSubChain] = useState(null);

  useEffect(() => {
    // הנח שיש נתונים — הבדיקה הישירה לישות לא עובדת לאנונימים
    setDbStats({ hasData: true });

    // טעינת סניפים דרך backend — עובד גם לאנונימיים
    getShufersalBranches({}).then(res => {
      const branchList = res.data?.branches || [];
      setBranches(branchList);
      const unique = [...new Set(branchList.map(b => b.sub_chain).filter(Boolean))].sort();
      setSubChains([
        DEFAULT_SUB_CHAIN_OPTION,
        ...unique.map(sc => ({ value: sc, label: sc }))
      ]);
    }).catch(() => {});
  }, []);

  const handleShowPromos = async () => {
    if (showPromos) { setShowPromos(false); return; }
    setShowPromos(true);
    setPromosLoading(true);
    const res = await getActivePromos({ sub_chain: subChain, limit: 300 });
    setPromos(res.data?.promos || []);
    setPromosLoading(false);
  };

  const addToCart = (product) => {
    addToShoppingList({ barcode: product.barcode, product_name: product.product_name });
    setCartItems(getShoppingList().map(i => i.barcode));
  };

  const handleSearch = async (e) => {
    e?.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    setSearched(true);

    const payload = {
      query: query.trim(),
      ...(subChain !== "all" && { sub_chain: subChain })
    };

    const res = await searchGroceryPrices(payload);
    if (res.data?.results) {
      setResults(res.data.results);
    } else {
      setError(res.data?.error || "שגיאה בחיפוש");
    }
    setLoading(false);
  };

  return (
    <div dir="rtl" className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Header */}
      <div className="bg-gradient-to-l from-red-700 to-red-600 text-white">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex items-center gap-3 mb-2">
            <img
              src="https://res.cloudinary.com/shufersal/image/upload/f_auto,q_auto/prod/site_resources/general_images/shufersal_red_logo.gif"
              alt="שופרסל"
              className="h-10 bg-white px-2 py-1 rounded-lg"
            />
            <div>
              <h1 className="text-2xl font-black">השוואת מחירים</h1>
              <p className="text-red-100 text-sm">שופרסל — כל תתי-הרשתות</p>
            </div>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="mt-5 flex flex-col sm:flex-row gap-3">
            <SearchAutocomplete
              value={query}
              onChange={setQuery}
              subChain={subChain}
              placeholder="חפש מוצר... (לחם, חלב, ביצים)"
              onSelect={(item) => {
                // בחירה מההצעות → מציג מיידית את התוצאות של אותו מוצר
                setQuery(item.product_name);
                setResults([item]);
                setSearched(true);
                setError(null);
              }}
            />
            <Select value={subChain} onValueChange={setSubChain}>
              <SelectTrigger className="h-12 bg-white text-slate-900 border-0 rounded-xl shadow-md w-full sm:w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {subChains.map(sc => (
                  <SelectItem key={sc.value} value={sc.value}>{sc.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="submit"
              disabled={loading || !query.trim()}
              className="h-12 px-6 bg-white text-red-600 hover:bg-red-50 font-bold rounded-xl shadow-md border-0"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
            </Button>
          </form>

          {/* Sub-chain badges + הסבר */}
          <div className="mt-4">
            <p className="text-red-100 text-xs mb-2 flex items-center gap-1">
              <Store className="w-3 h-3" />
              לחץ על שם רשת כדי לפתוח את רשימת הסניפים שלה — ומשם תוכל לצפות בכל המוצרים והמחירים של אותו סניף ספציפי
            </p>
            <div className="flex flex-wrap gap-2">
              {subChains.slice(1).map(sc => (
                <div key={sc.value} className="relative">
                  <button
                    onClick={() => setExpandedSubChain(expandedSubChain === sc.value ? null : sc.value)}
                    className={`text-xs px-3 py-1 rounded-full border transition-all flex items-center gap-1 ${
                      expandedSubChain === sc.value
                        ? "bg-white text-red-600 border-white font-bold"
                        : "bg-red-600 text-white border-red-400 hover:bg-red-500"
                    }`}
                  >
                    {sc.label}
                    <span className="opacity-70 text-[10px]">{expandedSubChain === sc.value ? '▲' : '▼'}</span>
                  </button>
                </div>
              ))}
            </div>

            {/* רשימת סניפים של הרשת הנבחרת */}
            {expandedSubChain && (
              <div className="mt-3 p-3 bg-white/10 rounded-xl border border-white/20">
                <p className="text-white text-xs font-bold mb-2">
                  סניפי {expandedSubChain} ({branches.filter(b => b.sub_chain === expandedSubChain).length}):
                </p>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                  {branches.filter(b => b.sub_chain === expandedSubChain).map(branch => (
                    <button
                      key={branch.branch_id}
                      onClick={() => { setSelectedBranch(branch); setExpandedSubChain(null); }}
                      className="text-xs px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/30 text-white border border-white/25 hover:border-white/50 transition-all whitespace-nowrap"
                    >
                      {branch.name}
                      {branch.city ? ` · ${branch.city}` : ''}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* מודל מוצרי סניף */}
          {selectedBranch && (
            <BranchProductsModal
              branch={selectedBranch}
              onClose={() => setSelectedBranch(null)}
            />
          )}

          {/* כפתורי פעולה */}
          <div className="mt-4 flex items-center gap-3">
            <Link to="/ShoppingList">
              <button className="flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm bg-white/90 text-slate-700 hover:bg-white transition-all">
                <ShoppingCart className="w-4 h-4" />
                רשימת קניות
                {cartItems.length > 0 && (
                  <span className="bg-red-500 text-white text-xs font-black rounded-full w-5 h-5 flex items-center justify-center">
                    {cartItems.length}
                  </span>
                )}
              </button>
            </Link>
            <button
              onClick={handleShowPromos}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition-all ${
                showPromos
                  ? "bg-orange-500 text-white"
                  : "bg-white/90 text-orange-600 hover:bg-white"
              }`}
            >
              <Tag className="w-4 h-4" />
              {showPromos ? "הסתר מבצעים" : "מוצרים במבצע"}
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-6">

        {/* תצוגת מוצרים במבצע */}
        {showPromos && (
          <div className="mb-6">
            <h2 className="text-lg font-black text-slate-800 mb-3 flex items-center gap-2">
              <Tag className="w-5 h-5 text-orange-500" />
              מוצרים במבצע
              {!promosLoading && <span className="text-sm font-normal text-slate-400">({promos.length} מוצרים)</span>}
            </h2>
            {promosLoading ? (
              <div className="text-center py-10">
                <Loader2 className="w-8 h-8 animate-spin text-orange-500 mx-auto mb-2" />
                <p className="text-slate-400 text-sm">טוען מבצעים...</p>
              </div>
            ) : promos.length === 0 ? (
              <p className="text-slate-400 text-center py-8">לא נמצאו מבצעים פעילים</p>
            ) : (
              <div className="space-y-3">
                {promos.map(product => {
                  // סה"כ חיסכון ממוצע על כל המבצעים של המוצר
                  const promosWithSavings = product.promos.filter(p => p.savings != null);
                  const totalSavings = promosWithSavings.reduce((s, p) => s + p.savings, 0);
                  const avgSavings = promosWithSavings.length > 0 ? totalSavings / promosWithSavings.length : null;
                  const bestSavings = promosWithSavings.length > 0 ? Math.max(...promosWithSavings.map(p => p.savings)) : null;
                  const bestPct = promosWithSavings.length > 0 ? Math.max(...promosWithSavings.map(p => p.savings_pct || 0)) : null;
                  const bestSavingsPerUnit = promosWithSavings.filter(p => p.savings_per_unit).length > 0
                    ? Math.max(...promosWithSavings.filter(p => p.savings_per_unit).map(p => p.savings_per_unit))
                    : null;

                  return (
                    <div key={product.barcode} className="bg-white rounded-xl border border-orange-100 shadow-sm overflow-hidden">
                      {/* כותרת מוצר */}
                      <div className="px-4 py-3 border-b border-orange-50 flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-800">{product.product_name || product.barcode}</p>
                          <p className="text-xs text-slate-400">ברקוד: {product.barcode}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <Badge className="bg-orange-500 text-white border-0 shrink-0">
                            🏷️ {product.promos.length > 1 ? `${product.promos.length} מבצעים` : 'מבצע'}
                          </Badge>
                          {bestPct != null && (
                            <span className="text-xs font-bold text-green-600">חיסכון עד {bestPct}%</span>
                          )}
                        </div>
                      </div>

                      {/* סיכום חיסכון */}
                      {(bestSavings != null || bestSavingsPerUnit != null) && (
                        <div className="px-4 py-2 bg-green-50 border-b border-green-100 flex flex-wrap gap-4 text-sm">
                          {bestSavings != null && (
                            <span className="text-green-700 font-semibold">
                              💰 חיסכון מקסימלי: <strong>{bestSavings.toFixed(2)} ₪</strong>
                            </span>
                          )}
                          {bestSavingsPerUnit != null && (
                            <span className="text-green-600">
                              ⚖️ חיסכון לגרם: <strong>{bestSavingsPerUnit.toFixed(3)} ₪/100גר'</strong>
                            </span>
                          )}
                          {promosWithSavings.length > 1 && avgSavings != null && (
                            <span className="text-slate-500 text-xs">
                              (ממוצע: {avgSavings.toFixed(2)} ₪)
                            </span>
                          )}
                        </div>
                      )}

                      {/* רשימת מבצעים */}
                      <div className="p-3 space-y-2">
                        {product.promos.map((promo, i) => (
                          <div key={i} className="bg-orange-50 rounded-lg px-3 py-2">
                            <div className="flex items-start gap-3">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-orange-800">{promo.description}</p>
                                <div className="flex flex-wrap gap-2 mt-1">
                                  <span className="text-xs text-slate-500">{promo.branch_name}</span>
                                  {promo.city && <span className="text-xs text-slate-400">• {promo.city}</span>}
                                  {promo.sub_chain_name && (
                                    <Badge variant="outline" className={`text-xs px-1.5 py-0 border ${SUB_CHAIN_COLORS[promo.sub_chain_name] || "bg-slate-100 text-slate-600"}`}>
                                      {promo.sub_chain_name}
                                    </Badge>
                                  )}
                                  {promo.end_date && (
                                    <span className="text-xs text-slate-400">עד {new Date(promo.end_date).toLocaleDateString('he-IL')}</span>
                                  )}
                                </div>
                              </div>
                              {/* מחירים */}
                              <div className="flex flex-col items-end shrink-0 gap-0.5">
                                {promo.promo_price > 0 && (
                                  <div className="text-right">
                                    <span className="text-base font-black text-orange-600">{promo.promo_price.toFixed(2)} ₪</span>
                                    {promo.min_qty > 1 && (
                                      <span className="text-xs text-orange-500 block">ל-{promo.min_qty} יחידות</span>
                                    )}
                                    {(!promo.min_qty || promo.min_qty <= 1) && (
                                      <span className="text-xs text-orange-400 block">ל-1 יחידה</span>
                                    )}
                                  </div>
                                )}
                                {promo.regular_price != null && (
                                  <div className="text-right">
                                    <span className="text-xs text-slate-400 line-through">{promo.regular_price.toFixed(2)} ₪</span>
                                    <span className="text-xs text-slate-300 block">מחיר רגיל ליחידה</span>
                                  </div>
                                )}
                                {promo.savings_pct != null && (
                                  <span className="text-xs font-bold text-green-600 bg-green-100 px-1.5 py-0.5 rounded-full">
                                    -{promo.savings_pct}%
                                  </span>
                                )}
                              </div>
                            </div>
                            {/* חיסכון לגרם */}
                            {promo.savings_per_unit != null && (
                              <div className="mt-1.5 flex gap-3 text-xs text-slate-500">
                                {promo.unit_price != null && (
                                  <span>מחיר רגיל ל-100גר': {promo.unit_price.toFixed(2)} ₪</span>
                                )}
                                <span className="text-green-600 font-medium">
                                  חיסכון: {promo.savings_per_unit.toFixed(3)} ₪/100גר'
                                </span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* No data yet */}
        {dbStats?.hasData === false && (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <ShoppingCart className="w-8 h-8 text-slate-400" />
            </div>
            <h2 className="text-xl font-bold text-slate-700 mb-2">מסד הנתונים ריק</h2>
            <p className="text-slate-500 mb-4 max-w-sm mx-auto">
              יש לבצע סנכרון ראשוני של המחירים מהאתר. גש ללוח הניהול כדי להתחיל.
            </p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="text-center py-16">
            <Loader2 className="w-10 h-10 animate-spin text-red-500 mx-auto mb-3" />
            <p className="text-slate-500">מחפש מחירים...</p>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Results */}
        {!loading && searched && results.length === 0 && !error && (
          <div className="text-center py-16">
            <Search className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-600 mb-1">לא נמצאו תוצאות</h3>
            <p className="text-slate-400">נסה מילת חיפוש אחרת</p>
          </div>
        )}

        {!loading && results.length > 0 && (
          <>
            <div className="flex items-center justify-between mb-4">
              <p className="text-slate-600 font-medium">
                נמצאו <span className="text-red-600 font-bold">{results.length}</span> מוצרים
              </p>
              {dbStats?.lastUpdate && (
                <p className="text-xs text-slate-400">
                  עדכון אחרון: {new Date(dbStats.lastUpdate).toLocaleDateString('he-IL')}
                </p>
              )}
            </div>
            <div className="space-y-4">
              {results.map(product => (
                <ProductResult
                  key={product.barcode}
                  product={product}
                  onAddToCart={addToCart}
                  inCart={cartItems.includes(product.barcode)}
                  onBranchClick={(b) => setSelectedBranch(b)}
                />
              ))}
            </div>
          </>
        )}

        {/* Empty state - before search */}
        {!searched && !loading && dbStats?.hasData !== false && (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-5">
              <Tag className="w-10 h-10 text-red-400" />
            </div>
            <h2 className="text-2xl font-black text-slate-800 mb-2">חסוך בקניות!</h2>
            <p className="text-slate-500 max-w-sm mx-auto">
              חפש מוצר וגלה את המחיר הכי זול בכל סניפי שופרסל — יש, דיל, שלי, BE ועוד
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {["לחם אחיד", "חלב 3%", "ביצים", "שמן זית", "קוטג'"].map(term => (
                <button
                  key={term}
                  onClick={() => { setQuery(term); }}
                  className="px-4 py-2 bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-600 rounded-full text-sm transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}