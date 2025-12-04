import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ChevronDown, ChevronUp, X, Search } from 'lucide-react';

export default function SimpleMultiSelectFilter({ options = [], selectedValues = [], onSelectionChange, title }) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const containerRef = useRef(null);
    
    // הגנות מקסימליות
    const safeOptions = Array.isArray(options) ? options : [];
    const safeSelectedValues = Array.isArray(selectedValues) ? selectedValues : [];

    // סינון האפשרויות לפי מונח החיפוש
    const filteredOptions = safeOptions.filter(option =>
        option.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // סגירת הרשימה בלחיצה חיצונית
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
                setSearchTerm(''); // נקה את החיפוש בסגירה
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    const toggleOption = (option) => {
        if (typeof onSelectionChange !== 'function') return;
        
        const isSelected = safeSelectedValues.includes(option);
        const newSelection = isSelected
            ? safeSelectedValues.filter(item => item !== option)
            : [...safeSelectedValues, option];
        
        onSelectionChange(newSelection);
    };

    const clearAll = () => {
        if (typeof onSelectionChange === 'function') {
            onSelectionChange([]);
        }
    };

    const handleToggleOpen = () => {
        setIsOpen(!isOpen);
        if (!isOpen) {
            setSearchTerm(''); // נקה חיפוש בפתיחה
        }
    };

    return (
        <div className="relative" ref={containerRef}>
            <Button
                variant="outline"
                onClick={handleToggleOpen}
                className="w-full sm:w-56 justify-between h-10"
            >
                <span className="truncate">
                    {safeSelectedValues.length > 0 ? `${title} (${safeSelectedValues.length})` : title}
                </span>
                {isOpen ? <ChevronUp className="ml-2 h-4 w-4" /> : <ChevronDown className="ml-2 h-4 w-4" />}
            </Button>

            {isOpen && (
                <div className="absolute top-full left-0 mt-1 w-full sm:w-56 bg-white border rounded-md shadow-lg z-50 max-h-64 flex flex-col">
                    {/* שורת חיפוש */}
                    <div className="p-2 border-b">
                        <div className="relative">
                            <Search className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                placeholder="חיפוש..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pr-8 h-8 text-sm"
                                autoFocus
                            />
                        </div>
                    </div>

                    {/* רשימת האפשרויות */}
                    <div className="flex-1 overflow-y-auto">
                        {filteredOptions.length === 0 ? (
                            <div className="p-3 text-sm text-gray-500">
                                {searchTerm ? 'לא נמצאו תוצאות לחיפוש' : 'אין אפשרויות זמינות'}
                            </div>
                        ) : (
                            <div className="p-2">
                                {filteredOptions.map((option, index) => (
                                    <div
                                        key={`${option}-${index}`}
                                        onClick={() => toggleOption(option)}
                                        className="flex items-center gap-2 p-2 hover:bg-gray-100 cursor-pointer rounded text-sm"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={safeSelectedValues.includes(option)}
                                            onChange={() => {}} // מטופל על ידי onClick
                                            className="rounded"
                                        />
                                        <span>{option}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* כפתור נקה הכל */}
                    {safeSelectedValues.length > 0 && (
                        <div className="border-t p-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                className="w-full text-xs"
                                onClick={clearAll}
                            >
                                נקה הכל
                            </Button>
                        </div>
                    )}
                </div>
            )}

            {/* הצגת הערכים הנבחרים מתחת לכפתור */}
            {safeSelectedValues.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                    {safeSelectedValues.map((value, index) => (
                        <Badge key={`selected-${value}-${index}`} variant="secondary" className="text-xs">
                            {value}
                            <button
                                type="button"
                                onClick={() => toggleOption(value)}
                                className="mr-1 ml-1 text-red-500 hover:text-red-700"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        </Badge>
                    ))}
                </div>
            )}
        </div>
    );
}