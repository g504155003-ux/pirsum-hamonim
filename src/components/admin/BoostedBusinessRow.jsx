import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { GripVertical, X, Check } from 'lucide-react';

export default function BoostedBusinessRow({
    provided,
    snapshot,
    business,
    index,
    total,
    isSaving,
    onMoveToPosition,
    onRemove,
}) {
    const currentPosition = index + 1;
    const [inputValue, setInputValue] = useState(String(currentPosition));

    // סנכרון השדה כשהמיקום משתנה מבחוץ (גרירה / הוספה / הסרה)
    useEffect(() => {
        setInputValue(String(currentPosition));
    }, [currentPosition]);

    const commitPosition = () => {
        const parsed = parseInt(inputValue, 10);
        if (!parsed || parsed === currentPosition) {
            setInputValue(String(currentPosition));
            return;
        }
        onMoveToPosition(business.id, parsed);
    };

    const hasUnsavedChange = String(currentPosition) !== inputValue && inputValue.trim() !== '';

    return (
        <div
            ref={provided.innerRef}
            {...provided.draggableProps}
            className={`flex items-center gap-3 p-3 bg-white border rounded-xl transition-all ${
                snapshot.isDragging ? 'shadow-lg border-teal-300 bg-teal-50' : 'border-slate-200 hover:border-slate-300'
            }`}
        >
            <div {...provided.dragHandleProps} className="text-slate-400 hover:text-slate-700 cursor-grab active:cursor-grabbing">
                <GripVertical className="w-5 h-5" />
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
                <Input
                    type="number"
                    min="1"
                    max={total}
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value)}
                    onBlur={commitPosition}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); }
                        if (e.key === 'Escape') { setInputValue(String(currentPosition)); e.currentTarget.blur(); }
                    }}
                    disabled={isSaving}
                    className="w-14 h-9 text-center font-bold text-amber-800 bg-amber-50 border-amber-200 focus-visible:ring-amber-400"
                    title="קבע מיקום (1 = ראשון)"
                />
                {hasUnsavedChange && (
                    <Button
                        size="sm"
                        variant="ghost"
                        onClick={commitPosition}
                        disabled={isSaving}
                        className="h-9 w-9 p-0 text-teal-600 hover:text-teal-700 hover:bg-teal-50"
                        title="העבר למיקום זה"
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