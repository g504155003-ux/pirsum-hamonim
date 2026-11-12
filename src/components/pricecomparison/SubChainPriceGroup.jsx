import { useState } from "react";
import { ChevronDown, ChevronUp, Tag, Store } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SUB_CHAIN_COLORS } from "./subChainColors";

/**
 * שורה מקובצת לפי תת-רשת:
 * - מציגה את שם התת-רשת + המחיר (זהה רק לסניפים שבקבוצה זו)
 * - לחיצה על השורה מציגה את רשימת הסניפים (ממוינת לפי שם)
 */
export default function SubChainPriceGroup({ group, isMin, rank, onBranchClick }) {
  const [expanded, setExpanded] = useState(false);
  const hasPromos = group.promos && group.promos.length > 0;
  const branches = group.branches; // כבר ממוין לפי שם

  return (
    <div className={`rounded-xl border transition-all ${
      isMin
        ? "bg-green-50 border-green-200 shadow-sm"
        : hasPromos
          ? "bg-orange-50/30 border-orange-100"
          : "bg-white border-slate-100"
    }`}>
      {/* Header — שורת התת-רשת */}
      <button
        type="button"
        onClick={() => setExpanded(e => !e)}
        className="w-full p-3 text-right flex items-start justify-between gap-2 relative"
      >
        {isMin && (
          <div className="absolute -top-2 -right-2 bg-green-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            הכי זול
          </div>
        )}
        <div className="flex items-start gap-2 flex-1 min-w-0">
          <span className="text-xs text-slate-400 mt-0.5 w-5 shrink-0">#{rank}</span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge
                variant="outline"
                className={`text-xs px-2 py-0.5 border font-bold ${SUB_CHAIN_COLORS[group.sub_chain] || "bg-slate-100 text-slate-600"}`}
              >
                {group.sub_chain}
              </Badge>
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <Store className="w-3 h-3" />
                {branches.length} סניפים
              </span>
              {hasPromos && (
                <Badge className="text-xs px-1.5 py-0 bg-orange-500 text-white border-0">
                  🏷️ {group.promos.length > 1 ? `${group.promos.length} מבצעים` : 'מבצע'}
                </Badge>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="text-left">
            <span className={`text-lg font-bold ${isMin ? "text-green-600" : "text-slate-800"}`}>
              {group.price.toFixed(2)} ₪
            </span>
            {group.unit_price > 0 && (
              <span className="text-xs text-slate-400 block">ל-100 גר': {group.unit_price.toFixed(2)} ₪</span>
            )}
          </div>
          {expanded
            ? <ChevronUp className="w-4 h-4 text-slate-400" />
            : <ChevronDown className="w-4 h-4 text-slate-400" />
          }
        </div>
      </button>

      {/* מבצעים */}
      {hasPromos && (
        <div className="px-3 pb-2 space-y-1">
          {group.promos.map((promo, i) => (
            <div key={i} className="flex items-start gap-1.5 bg-orange-50 border border-orange-200 rounded-lg px-2 py-1">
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
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* רשימת סניפים — מתפתחת */}
      {expanded && (
        <div className="border-t border-slate-100 p-2 max-h-72 overflow-y-auto bg-slate-50/50">
          <div className="flex flex-wrap gap-1.5">
            {branches.map(b => (
              <button
                key={b.branch_id}
                type="button"
                onClick={() => onBranchClick?.(b)}
                className="text-xs px-2.5 py-1 rounded-full bg-white hover:bg-red-50 text-slate-700 hover:text-red-600 border border-slate-200 hover:border-red-200 transition-all whitespace-nowrap"
              >
                {b.branch_name}
                {b.city ? ` · ${b.city}` : ''}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}