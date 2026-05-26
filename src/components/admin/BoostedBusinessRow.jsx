import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, Check, ChevronUp, ChevronDown } from 'lucide-react';

export default function BoostedBusinessRow({
    business,
    isSaving,
    onSetPosition,
    onRemove,
}) {
    const currentPosition = business.admin_boost_rank || 1;
    const [inputValue, setInputValue] = useState(String(currentPosition));

    // סנכרון השדה כשהמיקום משתנה מבחוץ (שמירה / טעינה מחדש)
    useEffect(() => {
        setInputValue(String(currentPosition));
    }, [currentPosition]);

    const commitPosition = (rawValue) => {
        const valueToCommit = rawValue !== undefined ? rawValue : inputValue;
        const parsed = parseInt(valueToCommit, 10);
        if (!parsed || isNaN(parsed) || parsed < 1) {
            setInputValue(String(currentPosition));
            return;
        }
        if (parsed === currentPosition) {
            setInputValue(String(currentPosition));
            return;
        }
        onSetPosition(business.id, parsed);
    };

    const handleStep = (delta) => {
        const next = currentPosition + delta;
        if (next < 1) return;
        onSetPosition(business.id, next);
    };

    const hasUnsavedChange = String(currentPosition) !== inputValue && inputValue.trim() !== '';

    return (
        <div className="flex items-center gap-3 p-3 bg-white border border-slate-200 hover:border-slate-300 rounded-xl transition-all">
            <div className="flex items-center gap-1 flex-shrink-0">
                <div className="flex flex-col">
                    <button
                        type="button"
                        onClick={() => handleStep(-1)}
                        disabled={isSaving || currentPosition <= 1}
                        className="h-[18px] w-5 flex items-center justify-center rounded-t border border-b-0 border-amber-200 bg-amber-50 hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed"
                        title="הקדם מיקום (-1)"
                    >
                        <ChevronUp className="w-3 h-3 text-amber-800" />
                    </button>
                    <button
                        type="button"
                        onClick={() => handleStep(1)}
                        disabled={isSaving}
                        className="h-[18px] w-5 flex items-center justify-center rounded-b border border-amber-200 bg-amber-50 hover:bg-amber-100 disabled:opacity-40 disabled:cursor-not-allowed"
                        title="אחר מיקום (+1)"
                    >
                        <ChevronDown className="w-3 h-3 text-amber-800" />
                    </button>
                </div>
                <Input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value.replace(/[^0-9]/g, ''))}
                    onBlur={(e) => commitPosition(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
                        if (e.key === 'Escape') { setInputValue(String(currentPosition)); e.currentTarget.blur(); }
                    }}
                    disabled={isSaving}
                    className="w-14 h-9 text-center font-bold text-amber-800 bg-amber-50 border-amber-200 focus-visible:ring-amber-400 px-1"
                    title="מיקום אבסולוטי בעמוד הבית (1 = ראשון)"
                />
                {hasUnsavedChange && (
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => commitPosition()}
                        disabled={isSaving}
                        className="h-9 w-9 p-0 text-teal-600 hover:text-teal-700 hover:bg-teal-50"
                        title="קבע מיקום"
                    >
                        <Check className="w-4 h-4" />
                    </Button>
                )}
            </div>

            <div className="flex-1 min-w-0">
                <div className="font-semibold text-slate-900 truncate">{business.name}</div>
                <div className="text-xs text-slate-500 truncate">
                    {business.categories?.slice(0, 3).join(', ')}
                </div>
            </div>

            <Button
                size="sm"
                variant="ghost"
                onClick={() => onRemove(business.id)}
                disabled={isSaving}
                className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
                <X className="w-4 h-4" />
            </Button>
        </div>
    );
}