import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChevronDown, ChevronUp, Search, X, Filter } from 'lucide-react';

function FilterSection({ title, items, selectedItems, onToggle, maxVisible = 5 }) {
    const [isExpanded, setIsExpanded] = useState(true);
    const [showAll, setShowAll] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    
    const filteredItems = items.filter(item => 
        item.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    const displayItems = showAll ? filteredItems : filteredItems.slice(0, maxVisible);
    const hasMore = filteredItems.length > maxVisible;
    
    return (
        <div className="border-b border-gray-200 pb-4 mb-4 last:border-b-0 last:mb-0 last:pb-0">
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="flex items-center justify-between w-full text-right font-semibold text-gray-800 mb-3 hover:text-purple-600 transition-colors"
            >
                <span>{title}</span>
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            
            {isExpanded && (
                <div className="space-y-2">
                    {items.length > 5 && (
                        <div className="relative mb-3">
                            <Search className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <Input
                                placeholder="חיפוש..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pr-8 h-8 text-sm"
                            />
                        </div>
                    )}
                    
                    <div className="space-y-1">
                        {displayItems.map((item, index) => {
                            const isSelected = selectedItems.includes(item);
                            return (
                                <label
                                    key={index}
                                    className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${
                                        isSelected ? 'bg-purple-50' : 'hover:bg-gray-50'
                                    }`}
                                >
                                    <Checkbox
                                        checked={isSelected}
                                        onCheckedChange={() => onToggle(item)}
                                        className="data-[state=checked]:bg-purple-600"
                                    />
                                    <span className={`text-sm ${isSelected ? 'text-purple-700 font-medium' : 'text-gray-700'}`}>
                                        {item}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                    
                    {hasMore && (
                        <button
                            onClick={() => setShowAll(!showAll)}
                            className="text-sm text-purple-600 hover:text-purple-700 font-medium mt-2"
                        >
                            {showAll ? 'הצג פחות' : `הצג עוד ${filteredItems.length - maxVisible}`}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

export default function SidebarFilters({
    cities,
    categories,
    selectedCities,
    selectedCategories,
    onCityToggle,
    onCategoryToggle,
    onClearAll,
    resultsCount,
    totalCount
}) {
    const hasActiveFilters = selectedCities.length > 0 || selectedCategories.length > 0;
    
    return (
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-4 text-white">
                <div className="flex items-center gap-2 mb-1">
                    <Filter className="w-5 h-5" />
                    <h3 className="font-bold text-lg">סינון עסקים</h3>
                </div>
                {hasActiveFilters && (
                    <p className="text-purple-100 text-sm">
                        מציג {resultsCount} מתוך {totalCount} עסקים
                    </p>
                )}
            </div>
            
            {/* Active Filters */}
            {hasActiveFilters && (
                <div className="p-3 bg-purple-50 border-b border-purple-100">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-purple-800">סינונים פעילים:</span>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={onClearAll}
                            className="text-purple-600 hover:text-purple-700 h-7 px-2 text-xs"
                        >
                            <X className="w-3 h-3 ml-1" />
                            נקה הכל
                        </Button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                        {selectedCities.map((city, idx) => (
                            <span
                                key={`city-${idx}`}
                                className="inline-flex items-center gap-1 bg-white text-purple-700 text-xs px-2 py-1 rounded-full border border-purple-200 cursor-pointer hover:bg-purple-100"
                                onClick={() => onCityToggle(city)}
                            >
                                {city}
                                <X className="w-3 h-3" />
                            </span>
                        ))}
                        {selectedCategories.map((cat, idx) => (
                            <span
                                key={`cat-${idx}`}
                                className="inline-flex items-center gap-1 bg-white text-purple-700 text-xs px-2 py-1 rounded-full border border-purple-200 cursor-pointer hover:bg-purple-100"
                                onClick={() => onCategoryToggle(cat)}
                            >
                                {cat}
                                <X className="w-3 h-3" />
                            </span>
                        ))}
                    </div>
                </div>
            )}
            
            {/* Filters */}
            <ScrollArea className="h-[calc(100vh-350px)] min-h-[300px]">
                <div className="p-4">
                    <FilterSection
                        title="🏙️ ערים"
                        items={cities}
                        selectedItems={selectedCities}
                        onToggle={onCityToggle}
                    />
                    
                    <FilterSection
                        title="📂 קטגוריות"
                        items={categories}
                        selectedItems={selectedCategories}
                        onToggle={onCategoryToggle}
                    />
                </div>
            </ScrollArea>
        </div>
    );
}