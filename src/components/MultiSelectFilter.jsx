import React, { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

export default function MultiSelectFilter({ options, selectedValues, onSelectionChange, title }) {
    const [open, setOpen] = useState(false);

    // הגנות חזקות: ודא תמיד שהערכים הם מערכים תקינים
    const safeOptions = Array.isArray(options) ? options : [];
    const safeSelectedValues = Array.isArray(selectedValues) ? selectedValues : [];

    const handleSelect = (currentValue) => {
        if (typeof onSelectionChange !== 'function') return;
        
        const newSelection = safeSelectedValues.includes(currentValue)
            ? safeSelectedValues.filter((value) => value !== currentValue)
            : [...safeSelectedValues, currentValue];
        onSelectionChange(newSelection);
        // אין לסגור את ה-Popover אוטומטית כדי לאפשר בחירה מרובה
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className="w-full sm:w-56 justify-between h-10"
                >
                    <span className="truncate">
                        {safeSelectedValues.length > 0 ? `${title} (${safeSelectedValues.length})` : title}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-56 p-0">
                <Command>
                    <CommandInput placeholder={`חיפוש ${title}...`} />
                    <CommandEmpty>לא נמצאו תוצאות.</CommandEmpty>
                    <CommandGroup className="max-h-60 overflow-y-auto">
                        {safeOptions.map((option) => (
                            <CommandItem
                                key={option}
                                value={option}
                                onSelect={handleSelect}
                            >
                                <Check
                                    className={cn(
                                        "mr-2 h-4 w-4",
                                        safeSelectedValues.includes(option) ? "opacity-100" : "opacity-0"
                                    )}
                                />
                                {option}
                            </CommandItem>
                        ))}
                    </CommandGroup>
                </Command>
                {safeSelectedValues.length > 0 && (
                     <div className="p-2 border-t">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="w-full text-xs"
                            onClick={() => onSelectionChange && onSelectionChange([])}
                        >
                            נקה בחירה
                        </Button>
                    </div>
                )}
            </PopoverContent>
        </Popover>
    );
}