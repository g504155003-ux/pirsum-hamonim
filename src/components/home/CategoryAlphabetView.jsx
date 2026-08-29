import React, { useState, useMemo } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * CategoryAlphabetView
 * תצוגת אותיות א-ב של תתי-הקטגוריות. מקבל את מפת הקטגוריות ומציג רק אותיות
 * שיש להן לפחות תת-קטגוריה אחת שמתחילה בהן. בלחיצה על אות נפרסות תתי-הקטגוריות.
 *
 * Props:
 *   mainCategoryMap: { [mainCat: string]: string[] }
 *   selectedValues: string[]
 *   onSelect: (val: string) => void
 */
const HEBREW_LETTERS = ['א','ב','ג','ד','ה','ו','ז','ח','ט','י','כ','ל','מ','נ','ס','ע','פ','צ','ק','ר','ש','ת'];
const FINAL_TO_REGULAR = { 'ך':'כ', 'ם':'מ', 'ן':'נ', 'ף':'פ', 'ץ':'צ' };

export default function CategoryAlphabetView({ mainCategoryMap, selectedValues, onSelect }) {
    const [expandedLetter, setExpandedLetter] = useState(null);

    const letterToSubs = useMemo(() => {
        const map = {};
        (Object.values(mainCategoryMap || {})).forEach(subs => {
            (subs || []).forEach(sub => {
                let first = (sub.trim()[0] || '').trim();
                if (!first) return;
                if (FINAL_TO_REGULAR[first]) first = FINAL_TO_REGULAR[first];
                if (!map[first]) map[first] = [];
                if (!map[first].includes(sub)) map[first].push(sub);
            });
        });
        // מיון תתי-הקטגוריות בתוך כל אות
        Object.keys(map).forEach(l => map[l].sort((a, b) => a.localeCompare(b, 'he')));
        return map;
    }, [mainCategoryMap]);

    const visibleLetters = HEBREW_LETTERS.filter(l => letterToSubs[l] && letterToSubs[l].length > 0);

    const isSelected = (val) => Array.isArray(selectedValues) && selectedValues.includes(val);

    const toggleLetter = (l) => setExpandedLetter(prev => (prev === l ? null : l));

    if (visibleLetters.length === 0) {
        return (
            <p className="text-center text-slate-400 text-xs py-4">אין תת-קטגוריות זמינות</p>
        );
    }

    return (
        <div className="space-y-1">
            {visibleLetters.map(letter => {
                const subs = letterToSubs[letter];
                const isExpanded = expandedLetter === letter;
                return (
                    <div key={letter}>
                        <div className="flex items-stretch rounded-xl overflow-hidden">
                            <button
                                onClick={() => toggleLetter(letter)}
                                className={cn(
                                    "flex-1 flex items-center gap-1 lg:gap-2 px-2 py-2 lg:py-2.5 text-right transition-colors",
                                    isExpanded ? "bg-teal-600 text-white" : "hover:bg-teal-50 text-slate-700"
                                )}
                            >
                                <div className={cn(
                                    "w-5 h-5 lg:w-7 lg:h-7 rounded-lg flex items-center justify-center flex-shrink-0 font-black",
                                    isExpanded ? "bg-white/20 text-white" : "bg-teal-50 text-teal-600"
                                )}>
                                    {letter}
                                </div>
                                <span className="text-[11px] lg:text-sm font-bold leading-tight">
                                    אות {letter}
                                </span>
                                <span className={cn(
                                    "text-[9px] lg:text-[10px] mr-auto",
                                    isExpanded ? "text-white/70" : "text-slate-400"
                                )}>
                                    {subs.length}
                                </span>
                            </button>
                            <button
                                onClick={() => toggleLetter(letter)}
                                className={cn(
                                    "px-2 flex items-center justify-center transition-colors",
                                    isExpanded ? "bg-teal-600 text-white hover:bg-teal-700" : "hover:bg-teal-100 text-slate-400"
                                )}
                                aria-label={isExpanded ? "מקפל" : "פותח"}
                            >
                                <ChevronDown className={cn("w-4 h-4 transition-transform", isExpanded && "rotate-180")} />
                            </button>
                        </div>

                        {isExpanded && (
                            <div className="pr-3 py-1 space-y-0.5">
                                {subs.map(sub => {
                                    const isSel = isSelected(sub);
                                    return (
                                        <button
                                            key={sub}
                                            onClick={() => onSelect(sub)}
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
    );
}