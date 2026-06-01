import React, { useState, useRef, useEffect } from 'react';
import { ChevronsUpDown, X, ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { AnimatePresence, motion } from 'framer-motion';

/**
 * CategoryFilterDropdown
 * Props:
 *   mainCategoryMap: { [mainCat: string]: string[] }  - map of main → sub categories
 *   selectedValues: string[]
 *   onChange: (values: string[]) => void
 *   className?: string
 */
export default function CategoryFilterDropdown({ mainCategoryMap, selectedValues, onChange, className }) {
    const [open, setOpen] = useState(false);
    const [hoveredMain, setHoveredMain] = useState(null);
    const ref = useRef(null);

    const mainCategories = Object.keys(mainCategoryMap || {}).sort();

    // Set first hovered on open
    useEffect(() => {
        if (open && mainCategories.length > 0 && !hoveredMain) {
            setHoveredMain(mainCategories[0]);
        }
    }, [open]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (ref.current && !ref.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const subCategories = hoveredMain ? (mainCategoryMap[hoveredMain] || []).sort() : [];

    const toggleValue = (val) => {
        const next = selectedValues.includes(val)
            ? selectedValues.filter(v => v !== val)
            : [...selectedValues, val];
        onChange(next);
    };

    const handleClear = (e) => {
        e.stopPropagation();
        onChange([]);
    };

    const isSelected = (val) => selectedValues.includes(val);

    const displayText = () => {
        if (selectedValues.length === 0) return 'כל הקטגוריות';
        if (selectedValues.length === 1) return selectedValues[0];
        return `${selectedValues.length} קטגוריות`;
    };

    return (
        <div className={cn("relative", className)} ref={ref} dir="rtl">
            {/* Trigger */}
            <Button
                variant="outline"
                role="combobox"
                onClick={() => setOpen(v => !v)}
                className={cn(
                    "w-full justify-between h-11 px-4 font-normal border-slate-200 bg-white hover:bg-slate-50 hover:text-slate-900 rounded-full shadow-sm hover:shadow-md transition-all",
                    selectedValues.length > 0 && "border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100 hover:text-teal-900"
                )}
            >
                <span className="truncate text-sm">{displayText()}</span>
                <div className="flex items-center gap-1 opacity-60 shrink-0">
                    {selectedValues.length > 0 && (
                        <div onClick={handleClear} className="hover:bg-teal-200 rounded-full p-0.5 cursor-pointer transition-colors">
                            <X className="h-3 w-3" />
                        </div>
                    )}
                    <ChevronsUpDown className="h-4 w-4" />
                </div>
            </Button>

            {/* Dropdown */}
            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.97 }}
                        transition={{ duration: 0.15 }}
                        className="absolute bottom-full mb-2 z-50 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden"
                        style={{ minWidth: 420, right: 0 }}
                    >
                        <div className="flex" style={{ minHeight: 260 }}>
                            {/* Main categories */}
                            <div className="w-44 flex-shrink-0 bg-slate-50 border-l border-slate-100 p-2 overflow-y-auto" style={{ maxHeight: 340 }}>
                                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold px-2 mb-2">קטגוריות ראשיות</p>
                                {mainCategories.map(cat => {
                                    const subCount = (mainCategoryMap[cat] || []).length;
                                    const isMainSelected = isSelected(cat);
                                    return (
                                        <button
                                            key={cat}
                                            onMouseEnter={() => setHoveredMain(cat)}
                                            onClick={() => toggleValue(cat)}
                                            className={cn(
                                                "w-full flex items-center justify-between gap-1 px-2 py-2 rounded-lg text-xs font-medium transition-all text-right",
                                                hoveredMain === cat
                                                    ? isMainSelected
                                                        ? 'bg-teal-600 text-white'
                                                        : 'bg-teal-50 text-teal-700'
                                                    : isMainSelected
                                                        ? 'bg-teal-100 text-teal-800'
                                                        : 'text-slate-600 hover:bg-white hover:text-teal-700'
                                            )}
                                        >
                                            <span className="truncate">{cat}</span>
                                            <div className="flex items-center gap-1 shrink-0">
                                                {isMainSelected && (
                                                    <div className={cn("w-1.5 h-1.5 rounded-full", hoveredMain === cat ? "bg-white" : "bg-teal-500")} />
                                                )}
                                                {subCount > 0 && (
                                                    <span className={cn("text-[10px] px-1 py-0.5 rounded-full", hoveredMain === cat ? "bg-white/20 text-white" : "bg-slate-200 text-slate-500")}>
                                                        {subCount}
                                                    </span>
                                                )}
                                                <ChevronLeft className="w-3 h-3 opacity-40" />
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Sub categories */}
                            <div className="flex-1 p-3 overflow-y-auto" style={{ maxHeight: 340 }}>
                                {hoveredMain ? (
                                    <>
                                        <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-2">
                                            תחת: <span className="text-teal-600 normal-case">{hoveredMain}</span>
                                        </p>
                                        {subCategories.length > 0 ? (
                                            <div className="space-y-0.5">
                                                {subCategories.map(sub => (
                                                    <button
                                                        key={sub}
                                                        onClick={() => toggleValue(sub)}
                                                        className={cn(
                                                            "w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all text-right",
                                                            isSelected(sub)
                                                                ? "bg-teal-50 text-teal-700 font-semibold"
                                                                : "text-slate-600 hover:bg-slate-50 hover:text-teal-700"
                                                        )}
                                                    >
                                                        <div className={cn(
                                                            "w-3.5 h-3.5 rounded-sm border flex items-center justify-center shrink-0 transition-all",
                                                            isSelected(sub) ? "bg-teal-600 border-teal-600" : "border-slate-300"
                                                        )}>
                                                            {isSelected(sub) && (
                                                                <svg viewBox="0 0 10 10" className="w-2.5 h-2.5 text-white" fill="currentColor">
                                                                    <path d="M1 5l3 3 5-5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                                                                </svg>
                                                            )}
                                                        </div>
                                                        <span className="truncate">{sub}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-xs text-slate-400 mt-4">אין קטגוריות משניות</p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-xs text-slate-400 mt-8 text-center">רחף על קטגוריה ראשית</p>
                                )}
                            </div>
                        </div>

                        {/* Footer */}
                        {selectedValues.length > 0 && (
                            <div className="border-t border-slate-100 px-3 py-2 flex items-center justify-between bg-slate-50">
                                <span className="text-xs text-slate-500">{selectedValues.length} נבחרו</span>
                                <button onClick={() => onChange([])} className="text-xs text-red-500 font-semibold hover:text-red-700 transition-colors">
                                    נקה הכל
                                </button>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}