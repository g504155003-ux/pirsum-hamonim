import React, { useState, useMemo } from "react";
import { Check, ChevronsUpDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";

export default function MultiSelectFilter({
  options,
  selectedValues,
  onChange,
  placeholder,
  searchPlaceholder,
  emptyMessage,
  className
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filteredOptions = useMemo(() => {
    if (!search) return options;
    return options.filter((option) =>
      option.toLowerCase().includes(search.toLowerCase())
    );
  }, [options, search]);

  const handleSelect = (value) => {
    const newSelected = selectedValues.includes(value)
      ? selectedValues.filter((item) => item !== value)
      : [...selectedValues, value];
    onChange(newSelected);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange([]);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "w-full justify-between h-10 px-3 font-normal border-slate-200 bg-white hover:bg-slate-50 hover:text-slate-900",
            selectedValues.length > 0 && "border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100 hover:text-teal-900",
            className
          )}
        >
          <div className="flex items-center gap-2 truncate">
            {selectedValues.length === 0 ? (
              <span className="text-slate-500">{placeholder}</span>
            ) : (
              <div className="flex items-center gap-1">
                 {selectedValues.length <= 2 ? (
                    <span className="truncate">
                      {selectedValues.join(", ")}
                    </span>
                 ) : (
                    <span>{selectedValues.length} נבחרו</span>
                 )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1 opacity-50 shrink-0">
             {selectedValues.length > 0 && (
                <div 
                    onClick={handleClear}
                    className="hover:bg-teal-200 rounded-full p-0.5 cursor-pointer transition-colors"
                >
                    <X className="h-3 w-3" />
                </div>
             )}
             <ChevronsUpDown className="h-4 w-4" />
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[280px] p-0" align="start">
        <Command shouldFilter={false}>
          <div className="flex items-center border-b px-3" cmdk-input-wrapper="">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <input
               value={search}
               onChange={(e) => setSearch(e.target.value)}
               className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 text-right dir-rtl"
               placeholder={searchPlaceholder || "חפש..."}
            />
          </div>
          <CommandList>
            <CommandEmpty>{emptyMessage || "לא נמצאו תוצאות"}</CommandEmpty>
            <CommandGroup className="max-h-[240px] overflow-auto custom-scrollbar">
              {filteredOptions.map((option) => (
                <CommandItem
                  key={option}
                  value={option}
                  onSelect={() => handleSelect(option)}
                  className="cursor-pointer flex items-center gap-2"
                >
                  <div
                    className={cn(
                      "mr-2 flex h-4 w-4 items-center justify-center rounded-sm border border-primary",
                      selectedValues.includes(option)
                        ? "bg-primary text-primary-foreground"
                        : "opacity-50 [&_svg]:invisible"
                    )}
                  >
                    <Check className={cn("h-4 w-4")} />
                  </div>
                  <span>{option}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            {selectedValues.length > 0 && (
                <>
                    <CommandSeparator />
                    <CommandGroup>
                        <CommandItem
                            onSelect={() => onChange([])}
                            className="justify-center text-center cursor-pointer text-sm font-medium text-destructive hover:bg-destructive/10"
                        >
                            נקה הכל
                        </CommandItem>
                    </CommandGroup>
                </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}