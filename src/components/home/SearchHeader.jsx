import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, X, SlidersHorizontal } from 'lucide-react';

export default function SearchHeader({
    searchTerm,
    onSearchChange,
    sortOption,
    onSortChange,
    onClearSearch,
    showMobileFilters,
    onToggleMobileFilters,
    hasActiveFilters
}) {
    return (
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-4">
            <div className="flex flex-col md:flex-row gap-3">
                {/* Search Input */}
                <div className="relative flex-1">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <Input
                        placeholder="חיפוש לפי שם עסק או תיאור..."
                        value={searchTerm}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="pr-10 h-12 text-base border-2 border-gray-200 rounded-xl focus:border-purple-400 focus:ring-purple-200"
                    />
                    {searchTerm && (
                        <button
                            onClick={onClearSearch}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    )}
                </div>
                
                {/* Sort */}
                <Select value={sortOption} onValueChange={onSortChange}>
                    <SelectTrigger className="w-full md:w-48 h-12 border-2 border-gray-200 rounded-xl">
                        <SelectValue placeholder="מיון לפי" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                        <SelectItem value="recipients">פופולריות</SelectItem>
                        <SelectItem value="newest">חדשים</SelectItem>
                        <SelectItem value="most_viewed">נצפים ביותר</SelectItem>
                    </SelectContent>
                </Select>
                
                {/* Mobile Filter Toggle */}
                <Button
                    variant="outline"
                    onClick={onToggleMobileFilters}
                    className={`md:hidden h-12 rounded-xl border-2 ${hasActiveFilters ? 'border-purple-400 bg-purple-50 text-purple-700' : 'border-gray-200'}`}
                >
                    <SlidersHorizontal className="w-5 h-5 ml-2" />
                    סינון
                    {hasActiveFilters && (
                        <span className="mr-1 bg-purple-600 text-white text-xs px-1.5 py-0.5 rounded-full">!</span>
                    )}
                </Button>
            </div>
        </div>
    );
}