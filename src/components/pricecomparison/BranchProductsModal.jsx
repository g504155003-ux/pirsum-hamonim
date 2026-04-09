import { useState, useEffect, useCallback } from "react";
import { X, Search, Loader2, Tag, ChevronDown, Store } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { getBranchProducts } from "@/functions/getBranchProducts";
import { SUB_CHAIN_COLORS } from "./subChainColors";

const PAGE_SIZE = 100;

function ProductRow({ product }) {
  const hasPromos = product.promos && product.promos.length > 0;
  const bestPromo = hasPromos ? product.promos[0] : null;

  return (
    <div className={`flex items-start justify-between gap-3 px-4 py-3 border-b border-slate-50 hover:bg-slate-50/50 transition-colors ${hasPromos ? 'bg-orange-50/30' : ''}`}>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-800 leading-tight">{product.product_name || product.barcode}</p>
        <p className="text-xs text-slate-400 mt-0.5">ברקוד: {product.barcode}</p>
        {hasPromos && bestPromo && (
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            <Tag className="w-3 h-3 text-orange-500 shrink-0" />
            <span className="text-xs text-orange-700 font-medium">{bestPromo.description}</span>
            {bestPromo.end_date && (
              <span className="text-xs text-slate-400">עד {new Date(bestPromo.end_date).toLocaleDateString('he-IL')}</span>
            )}
          </div>
        )}
      </div>
      <div className="text-right shrink-0">
        <span className="text-base font-bold text-slate-800">{product.price?.toFixed(2)} ₪</span>
        {hasPromos && bestPromo?.promo_price > 0 && (
          <div className="mt-0.5">
            <span className="text-sm font-black text-orange-600">{bestPromo.promo_price.toFixed(2)} ₪</span>
            <span className="text-xs text-orange-400 block">מחיר מבצע</span>
          </div>
        )}
        {product.unit_price > 0 && (
          <span className="text-xs text-slate-400 block">100גר': {product.unit_price.toFixed(2)} ₪</span>
        )}
      </div>
    </div>
  );
}

export default function BranchProductsModal({ branch, onClose }) {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [showPromoOnly, setShowPromoOnly] = useState(false);

  const fetchProducts = useCallback(async (branchId, currentPage, currentSearch, reset = false) => {
    if (reset) setLoading(true); else setLoadingMore(true);
    const res = await getBranchProducts({
      branch_id: branchId,
      page: currentPage,
      page_size: PAGE_SIZE,
      search: currentSearch
    });
    const data = res.data;
    if (data?.products) {
      setProducts(prev => reset ? data.products : [...prev, ...data.products]);
      setTotal(data.total);
      setHasMore(data.has_more);
      setPage(currentPage);
    }
    if (reset) setLoading(false); else setLoadingMore(false);
  }, []);

  useEffect(() => {
    fetchProducts(branch.branch_id, 0, '', true);
  }, [branch.branch_id]);

  const handleSearch = (e) => {
    e.preventDefault();
    const val = searchInput.trim();
    setSearch(val);
    setPage(0);
    fetchProducts(branch.branch_id, 0, val, true);
  };

  const loadMore = () => {
    fetchProducts(branch.branch_id, page + 1, search, false);
  };

  const subChainColor = SUB_CHAIN_COLORS[branch.sub_chain] || 'bg-slate-100 text-slate-600';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" dir="rtl">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-2xl max-h-[90vh] sm:max-h-[85vh] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-l from-red-700 to-red-600 text-white px-4 py-4 flex-shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2 flex-1 min-w-0">
              <Store className="w-5 h-5 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <h2 className="font-black text-lg leading-tight truncate">{branch.name}</h2>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  {branch.city && <span className="text-red-100 text-sm">{branch.city}</span>}
                  {branch.address && <span className="text-red-200 text-xs">{branch.address}</span>}
                  <Badge className={`text-xs px-2 py-0 border ${subChainColor}`}>
                    {branch.sub_chain}
                  </Badge>
                </div>
                {total !== null && (
                  <p className="text-red-100 text-sm mt-1">
                    {total.toLocaleString()} מוצרים בסניף
                  </p>
                )}
              </div>
            </div>
            <button onClick={onClose} className="p-1 hover:bg-red-500 rounded-lg transition-colors shrink-0">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* חיפוש פנימי */}
          <form onSubmit={handleSearch} className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                placeholder="חפש בתוך הסניף..."
                className="pr-9 h-9 text-sm bg-white text-slate-900 border-0 rounded-lg"
                dir="rtl"
              />
            </div>
            <button
              type="submit"
              className="px-3 h-9 bg-white text-red-600 hover:bg-red-50 font-bold rounded-lg text-sm"
            >
              חפש
            </button>
            {search && (
              <button
                type="button"
                onClick={() => { setSearchInput(''); setSearch(''); fetchProducts(branch.branch_id, 0, '', true); }}
                className="px-3 h-9 bg-red-500 text-white hover:bg-red-400 rounded-lg text-sm"
              >
                נקה
              </button>
            )}
          </form>
        </div>

        {/* Products List */}
        <div className="flex-1 overflow-y-auto">
          {/* כפתור מבצעים */}
          <div className="px-4 py-2 border-b border-slate-100 bg-white flex items-center gap-2">
            <button
              onClick={() => setShowPromoOnly(v => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold transition-all ${
                showPromoOnly
                  ? "bg-orange-500 text-white"
                  : "bg-orange-50 text-orange-600 border border-orange-200 hover:bg-orange-100"
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              מוצרים במבצע
            </button>
            {showPromoOnly && (
              <span className="text-xs text-slate-400">
                מציג מוצרים עם מבצע בלבד
              </span>
            )}
          </div>
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-red-500" />
              <p className="text-slate-500 text-sm">טוען מוצרים...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Search className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p>לא נמצאו מוצרים</p>
            </div>
          ) : (
            <>
              {/* כותרת עמודות */}
              <div className="flex justify-between px-4 py-2 bg-slate-50 border-b border-slate-100 text-xs text-slate-500 font-medium">
                <span>שם מוצר</span>
                <span>מחיר</span>
              </div>
              {(showPromoOnly ? products.filter(p => p.promos && p.promos.length > 0) : products).map((product, i) => (
                <ProductRow key={`${product.barcode}-${i}`} product={product} />
              ))}
              {hasMore && (
                <div className="flex justify-center py-4">
                  <button
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="flex items-center gap-2 px-6 py-2 bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-600 rounded-full text-sm font-medium transition-colors"
                  >
                    {loadingMore ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                    טען עוד מוצרים
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}