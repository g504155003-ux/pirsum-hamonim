import React, { useState, useEffect } from 'react';
import { ChevronsUpDown, X, ChevronLeft, LayoutGrid } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { getIconByKey } from '@/lib/iconMap';

/**
 * CategoryFilterDropdown
 * Props:
 *   mainCategoryMap: { [mainCat: string]: string[] }  - map of main → sub categories
 *   selectedValues: string[]
 *   onChange: (values: string[]) => void
 *   className?: string
 */
export default function CategoryFilterDropdown({ mainCategoryMap, iconMap, selectedValues, onChange, className }) {
    const [open, setOpen] = useState(false);
    const [hoveredMain, setHoveredMain] = useState(null);

    const mainCategories = Object.keys(mainCategoryMap || {}).sort();

    // Set first hovered on open
    useEffect(() => {
        if (open && mainCategories.length > 0 && !hoveredMain) {
            setHoveredMain(mainCategories[0]);
        }
    }, [open]);

    const subCategories = hoveredMain ? (mainCategoryMap[hoveredMain] || []).sort() : [];

    const toggleValue = (val) => {
        // אם בוחרים תת-קטגוריה, יש להסיר את קטגוריית העל שמכילה אותה מהבחירה
        // כדי שהסינון יתבצע רק לפי תת-הקטגוריה הספציפית
        const parentMain = Object.entries(mainCategoryMap || {}).find(
            ([, subs]) => Array.isArray(subs) && subs.includes(val)
        )?.[0];

        const next = selectedValues.includes(val)
            ? selectedValues.filter(v => v !== val)
            : [...selectedValues.filter(v => v !== parentMain), val];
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
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className={cn(
                        "w-full justify-between h-11 px-4 font-normal border-slate-200 bg-white hover:bg-slate-50 hover:text-slate-900 rounded-full shadow-sm hover:shadow-md transition-all",
                        selectedValues.length > 0 && "border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100 hover:text-teal-900",
                        className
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
            </PopoverTrigger>
            <PopoverContent className="p-0 w-[700px] max-w-[95vw] rounded-2xl overflow-hidden shadow-2xl border border-slate-100" align="start" dir="rtl" sideOffset={8} style={{ boxShadow: '0 25px 60px -12px rgba(0,0,0,0.18)' }}>
                {/* Header */}
                <div className="bg-gradient-to-l from-slate-900 to-slate-800 px-5 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="bg-teal-500/20 p-1.5 rounded-lg">
                            <LayoutGrid className="w-4 h-4 text-teal-400" />
                        </div>
                        <div>
                            <p className="text-white font-bold text-sm">כל הקטגוריות</p>
                            <p className="text-slate-400 text-xs">{mainCategories.length} קטגוריות על פעילות</p>
                        </div>
                    </div>
                    {selectedValues.length > 0 && (
                        <button onClick={() => onChange([])} className="text-xs text-red-400 hover:text-red-300 font-semibold transition-colors">
                            נקה הכל
                        </button>
                    )}
                </div>

                {/* Body */}
                <div className="flex bg-white" style={{ minHeight: 320 }}>
                    {/* Main categories grid */}
                    <div className="w-[300px] flex-shrink-0 bg-slate-50 border-l border-slate-100 p-3 overflow-y-auto" style={{ maxHeight: 360 }}>
                        <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold px-2 mb-2">קטגוריות על</p>
                        <div className="grid grid-cols-2 gap-2">
                            {mainCategories.map(cat => {
                                const Icon = getIconByKey(iconMap?.[cat]);
                                const isHovered = hoveredMain === cat;
                                const isMainSelected = isSelected(cat);
                                return (
                                    <button
                                        key={cat}
                                        onClick={() => { setHoveredMain(cat); toggleValue(cat); }}
                                        className={`flex flex-col items-center gap-2 p-3 rounded-xl text-center transition-all duration-200 ${
                                            isHovered
                                                ? isMainSelected
                                                    ? 'bg-teal-600 text-white shadow-lg scale-105'
                                                    : 'bg-teal-50 text-teal-700 shadow-md border border-teal-100'
                                                : isMainSelected
                                                    ? 'bg-teal-100 text-teal-800 border border-teal-200'
                                                    : 'bg-white text-slate-600 hover:bg-teal-50 hover:text-teal-700 border border-slate-100'
                                        }`}
                                    >
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                                            isHovered && !isMainSelected ? 'bg-teal-100 text-teal-600'
                                            : isMainSelected ? 'bg-white/20'
                                            : 'bg-teal-50 text-teal-600'
                                        }`}>
                                            {Icon ? <Icon className="w-5 h-5" /> : <LayoutGrid className="w-5 h-5" />}
                                        </div>
                                        <span className="text-xs font-bold block leading-tight">{cat}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Sub categories */}
                    <div className="flex-1 p-4 overflow-y-auto" style={{ maxHeight: 360 }}>
                        {hoveredMain ? (
                            <>
                                <div className="flex items-center justify-between mb-3">
                                    <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">
                                        תחת: <span className="text-teal-600 normal-case">{hoveredMain}</span>
                                    </p>
                                </div>
                                {subCategories.length > 0 ? (
                                    <div className="grid grid-cols-2 gap-2">
                                        {subCategories.map(sub => {
                                            const SubIcon = getIconByKey(iconMap?.[hoveredMain]);
                                            const isSel = isSelected(sub);
                                            return (
                                                <button
                                                    key={sub}
                                                    onClick={() => toggleValue(sub)}
                                                    className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 text-right w-full border ${
                                                        isSel
                                                            ? 'bg-teal-50 border-teal-200 text-teal-700'
                                                            : 'border-transparent hover:bg-teal-50 hover:border-teal-100 text-slate-700'
                                                    }`}
                                                >
                                                    <div className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all flex-shrink-0 ${
                                                        isSel ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-teal-100 group-hover:text-teal-600'
                                                    }`}>
                                                        {isSel ? (
                                                            <svg viewBox="0 0 10 10" className="w-3 h-3 text-white" fill="currentColor">
                                                                <path d="M1 5l3 3 5-5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                                                            </svg>
                                                        ) : (
                                                            SubIcon ? <SubIcon className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />
                                                        )}
                                                    </div>
                                                    <span className="text-sm font-medium truncate">{sub}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="text-center py-8">
                                        <p className="text-sm text-slate-400">אין תתי קטגוריות מוגדרות</p>
                                    </div>
                                )}
                            </>
                        ) : (
                            <p className="text-xs text-slate-400 mt-8 text-center">רחף על קטגוריית על לצפייה בתתי הקטגוריות</p>
                        )}
                    </div>
                </div>

                {/* Footer — selected chips */}
                <div className="bg-white border-t border-slate-100 px-4 py-3">
                    {selectedValues.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                            {selectedValues.map(val => (
                                <span key={val} className="inline-flex items-center gap-1.5 bg-teal-50 border border-teal-200 text-teal-700 text-xs font-medium px-2.5 py-1 rounded-full">
                                    {val}
                                    <button
                                        onClick={() => toggleValue(val)}
                                        className="text-teal-400 hover:text-teal-700 transition-colors"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </span>
                            ))}
                        </div>
                    ) : (
                        <p className="text-xs text-slate-400 mb-2">טרם נבחרו קטגוריות</p>
                    )}
                    <div className="flex items-center justify-between">
                        {selectedValues.length > 0 ? (
                            <button onClick={() => onChange([])} className="text-xs text-red-500 font-semibold hover:text-red-700 transition-colors">
                                נקה הכל
                            </button>
                        ) : <span />}
                        <button
                            onClick={() => setOpen(false)}
                            className="text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 px-4 py-1.5 rounded-lg transition-colors"
                        >
                            סיום
                        </button>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}