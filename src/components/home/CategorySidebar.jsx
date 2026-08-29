import React, { useState } from 'react';
import { ChevronDown, LayoutGrid, Check, Type } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getIconByKey } from '@/lib/iconMap';
import CategoryAlphabetView from '@/components/home/CategoryAlphabetView';

/**
 * CategorySidebar
 * Sticky/inline list of super-categories with expandable sub-categories (accordion).
 * Props:
 *   mainCategoryMap: { [mainCat: string]: string[] }
 *   iconMap: { [mainCat: string]: string }  - icon keys
 *   selectedValues: string[]
 *   onChange: (values: string[]) => void
 */
export default function CategorySidebar({ mainCategoryMap, iconMap, selectedValues, onChange }) {
    const [expanded, setExpanded] = useState(() => new Set());
    const [view, setView] = useState('categories'); // 'categories' (ברירת מחדל) | 'alphabet'

    const mainCategories = Object.keys(mainCategoryMap || {}).sort();

    const toggleExpand = (cat) => {
        setExpanded(prev => {
            const next = new Set(prev);
            if (next.has(cat)) next.delete(cat);
            else next.add(cat);
            return next;
        });
    };

    const isSelected = (val) => Array.isArray(selectedValues) && selectedValues.includes(val);

    const toggleValue = (val) => {
        // בחירת תת-קטגוריה מסירה את קטגוריית העל שמכילה אותה כדי לסנן רק לפי התת-קטגוריה
        const parentMain = Object.entries(mainCategoryMap || {}).find(
            ([, subs]) => Array.isArray(subs) && subs.includes(val)
        )?.[0];

        const next = isSelected(val)
            ? selectedValues.filter(v => v !== val)
            : [...selectedValues.filter(v => v !== parentMain), val];
        onChange(next);
    };

    if (mainCategories.length === 0) {
        return (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 text-center text-sm text-slate-400">
                אין קטגוריות זמינות
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-l from-slate-900 to-slate-800 px-3 py-2 lg:px-4 lg:py-3 flex items-center gap-2">
                <div className="bg-teal-500/20 p-1 lg:p-1.5 rounded-lg">
                    <LayoutGrid className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-teal-400" />
                </div>
                <div>
                    <p className="text-white font-bold text-xs lg:text-sm">כל הקטגוריות</p>
                    <p className="text-slate-400 text-[9px] lg:text-[10px]">{mainCategories.length} קטגוריות על פעילות</p>
                </div>
            </div>

            {/* טאבים: לפי קטגוריות / לפי א-ב */}
            <div className="grid grid-cols-2 gap-1 p-1 lg:p-2 bg-slate-50 border-b border-slate-100">
                <button
                    onClick={() => setView('categories')}
                    className={cn(
                        "flex items-center justify-center gap-1.5 px-2 py-1.5 lg:py-2 rounded-lg text-[11px] lg:text-xs font-bold transition-all border",
                        view === 'categories'
                            ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                            : "text-slate-600 hover:bg-slate-100 border-slate-300 border-2"
                    )}
                >
                    <LayoutGrid className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
                    לפי קטגוריות
                </button>
                <button
                    onClick={() => setView('alphabet')}
                    className={cn(
                        "flex items-center justify-center gap-1.5 px-2 py-1.5 lg:py-2 rounded-lg text-[11px] lg:text-xs font-bold transition-all border-2",
                        view === 'alphabet'
                            ? "bg-teal-600 text-white border-teal-600 shadow-sm"
                            : "text-slate-600 hover:bg-slate-100 border-slate-300"
                    )}
                >
                    <Type className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
                    לפי א-ב
                </button>
            </div>

            {/* Body */}
            <div className="p-1 lg:p-2 max-h-[calc(100vh-13rem)] overflow-y-auto">
                {selectedValues.length > 0 && (
                    <button
                        onClick={() => onChange([])}
                        className="w-full text-[11px] lg:text-xs text-red-500 font-semibold hover:text-red-700 hover:bg-red-50 rounded-lg px-2 py-1 lg:px-3 lg:py-1.5 mb-2 transition-colors text-right"
                    >
                        נקה בחירה ({selectedValues.length})
                    </button>
                )}

                {view === 'alphabet' && (
                    <CategoryAlphabetView
                        mainCategoryMap={mainCategoryMap}
                        selectedValues={selectedValues}
                        onSelect={toggleValue}
                    />
                )}

                {view === 'categories' && (
                <div className="space-y-1">
                    {mainCategories.map(cat => {
                        const Icon = getIconByKey(iconMap?.[cat]);
                        const isExpanded = expanded.has(cat);
                        const isMainSelected = isSelected(cat);
                        const subs = (mainCategoryMap[cat] || []).sort();
                        const hasSubs = subs.length > 0;

                        return (
                            <div key={cat}>
                                <div className="flex items-stretch rounded-xl overflow-hidden">
                                    <button
                                        onClick={() => { toggleValue(cat); if (hasSubs) toggleExpand(cat); }}
                                        className={cn(
                                            "flex-1 flex items-center gap-1 lg:gap-2 px-1 lg:px-2 py-2 lg:py-2.5 text-right transition-colors",
                                            isMainSelected
                                                ? "bg-teal-600 text-white"
                                                : "hover:bg-teal-50 text-slate-700"
                                        )}
                                    >
                                        <div className={cn(
                                            "w-5 h-5 lg:w-7 lg:h-7 rounded-lg flex items-center justify-center flex-shrink-0",
                                            isMainSelected ? "bg-white/20 text-white" : "bg-teal-50 text-teal-600"
                                        )}>
                                            {Icon ? <Icon className="w-3 h-3 lg:w-4 lg:h-4" /> : <LayoutGrid className="w-3 h-3 lg:w-4 lg:h-4" />}
                                        </div>
                                        <span className="text-[11px] lg:text-sm font-bold leading-tight break-words lg:truncate lg:whitespace-nowrap">{cat}</span>
                                    </button>
                                    {hasSubs && (
                                        <button
                                            onClick={() => toggleExpand(cat)}
                                            className={cn(
                                                "px-2 flex items-center justify-center transition-colors",
                                                isMainSelected ? "bg-teal-600 text-white hover:bg-teal-700" : "hover:bg-teal-100 text-slate-400"
                                            )}
                                            aria-label={isExpanded ? "מקפל" : "פותח"}
                                        >
                                            <ChevronDown className={cn("w-4 h-4 transition-transform", isExpanded && "rotate-180")} />
                                        </button>
                                    )}
                                </div>

                                {hasSubs && isExpanded && (
                                    <div className="pr-3 py-1 space-y-0.5">
                                        {subs.map(sub => {
                                            const isSel = isSelected(sub);
                                            return (
                                                <button
                                                    key={sub}
                                                    onClick={() => toggleValue(sub)}
                                                    className={cn(
                                                        "w-full flex items-center gap-2 px-2 py-1 lg:px-3 lg:py-1.5 rounded-lg text-right text-[11px] lg:text-sm transition-colors",
                                                        isSel
                                                            ? "bg-teal-50 text-teal-700 font-bold"
                                                            : "text-slate-600 hover:bg-slate-50"
                                                    )}
                                                >
                                                    <div className={cn(
                                                        "w-1.5 h-1.5 rounded-full flex-shrink-0",
                                                        isSel ? "bg-teal-600" : "bg-slate-300"
                                                    )} />
                                                    <span className="truncate flex-1">{sub}</span>
                                                    {isSel && <Check className="w-3 lg:w-3.5 h-3 lg:h-3.5 text-teal-600 flex-shrink-0" />}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
                )}
            </div>
        </div>
    );
}