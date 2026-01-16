import React, { useState } from 'react';
import { Search, X, ChevronDown, Check, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';

export default function SearchHeader({
    searchTerm,
    onSearchChange,
    sortOption,
    onSortChange,
    onClearSearch,
    cities = [],
    categories = [],
    selectedCities = [],
    selectedCategories = [],
    onCityToggle,
    onCategoryToggle,
    showNewOnly = false,
    onToggleNewOnly,
    hasNewBusinessesThisWeek = false
}) {
    const [citySearchTerm, setCitySearchTerm] = useState('');
    const [categorySearchTerm, setCategorySearchTerm] = useState('');

    const filteredCities = cities.filter(city =>
        city.toLowerCase().includes(citySearchTerm.toLowerCase())
    );

    const filteredCategories = categories.filter(category =>
        category.toLowerCase().includes(categorySearchTerm.toLowerCase())
    );

    return (
        <div className="space-y-3">
            {/* All Filters in One Row on Desktop, Two Rows on Mobile */}
            <div className={`grid grid-cols-2 gap-3 ${hasNewBusinessesThisWeek ? 'md:grid-cols-5' : 'md:grid-cols-4'}`}>
                {/* Search Input */}
                <div className="relative">
                    <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <Input
                        type="text"
                        placeholder="חיפוש..."
                        value={searchTerm}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="pr-10 pl-10 h-12 text-base border-gray-300 focus:border-purple-500 focus:ring-purple-500 rounded-xl"
                    />
                    {searchTerm && (
                        <button
                            onClick={onClearSearch}
                            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    )}
                </div>

                {/* Cities Filter */}
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            variant="outline"
                            className="w-full h-12 border-gray-300 rounded-xl justify-between"
                        >
                            <span className="truncate">
                                {selectedCities.length === 0 ? 'בחר ערים' : `${selectedCities.length} ערים`}
                            </span>
                            <ChevronDown className="w-4 h-4 opacity-50" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-64 p-3" align="start">
                        <div className="mb-3">
                            <Input
                                type="text"
                                placeholder="חיפוש עיר..."
                                value={citySearchTerm}
                                onChange={(e) => setCitySearchTerm(e.target.value)}
                                className="h-9 text-sm"
                            />
                        </div>
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                            {filteredCities.map((city) => (
                                <div key={city} className="flex items-center gap-2">
                                    <Checkbox
                                        id={`city-${city}`}
                                        checked={selectedCities.includes(city)}
                                        onCheckedChange={() => onCityToggle(city)}
                                    />
                                    <label
                                        htmlFor={`city-${city}`}
                                        className="text-sm flex-1 cursor-pointer"
                                    >
                                        {city}
                                    </label>
                                    {selectedCities.includes(city) && (
                                        <Check className="w-4 h-4 text-purple-600" />
                                    )}
                                </div>
                            ))}
                        </div>
                    </PopoverContent>
                </Popover>

                {/* Categories Filter */}
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            variant="outline"
                            className="w-full h-12 border-gray-300 rounded-xl justify-between"
                        >
                            <span className="truncate">
                                {selectedCategories.length === 0 ? 'בחר קטגוריות' : `${selectedCategories.length} קטגוריות`}
                            </span>
                            <ChevronDown className="w-4 h-4 opacity-50" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-64 p-3" align="start">
                        <div className="mb-3">
                            <Input
                                type="text"
                                placeholder="חיפוש קטגוריה..."
                                value={categorySearchTerm}
                                onChange={(e) => setCategorySearchTerm(e.target.value)}
                                className="h-9 text-sm"
                            />
                        </div>
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                            {filteredCategories.map((category) => (
                                <div key={category} className="flex items-center gap-2">
                                    <Checkbox
                                        id={`category-${category}`}
                                        checked={selectedCategories.includes(category)}
                                        onCheckedChange={() => onCategoryToggle(category)}
                                    />
                                    <label
                                        htmlFor={`category-${category}`}
                                        className="text-sm flex-1 cursor-pointer"
                                    >
                                        {category}
                                    </label>
                                    {selectedCategories.includes(category) && (
                                        <Check className="w-4 h-4 text-purple-600" />
                                    )}
                                </div>
                            ))}
                        </div>
                    </PopoverContent>
                </Popover>

                {/* Sort Dropdown */}
                <Select value={sortOption} onValueChange={onSortChange}>
                    <SelectTrigger className="w-full h-12 border-gray-300 rounded-xl">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="recipients">פופולריות</SelectItem>
                        <SelectItem value="newest">חדשים</SelectItem>
                        <SelectItem value="most_viewed">נצפים ביותר</SelectItem>
                        <SelectItem value="with_recommendations">עסקים עם המלצות</SelectItem>
                    </SelectContent>
                </Select>

                {/* New This Week Button - Only show if there are new businesses */}
                {hasNewBusinessesThisWeek && (
                    <Button
                        variant={showNewOnly ? "default" : "outline"}
                        className={`whitespace-nowrap h-12 ${showNewOnly ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-green-50 border-green-300 text-green-700 hover:bg-green-100'}`}
                        onClick={onToggleNewOnly}
                    >
                        <Sparkles className="w-4 h-4 ml-2" />
                        חדשים מהשבוע
                    </Button>
                )}
                </div>
            
            {/* Active Filters Display */}
            {(selectedCities.length > 0 || selectedCategories.length > 0 || showNewOnly) && (
                <div className="flex flex-wrap gap-2">
                    {selectedCities.map((city) => (
                        <Badge
                            key={city}
                            variant="secondary"
                            className="cursor-pointer hover:bg-red-100"
                            onClick={() => onCityToggle(city)}
                        >
                            {city} ✕
                        </Badge>
                    ))}
                    {selectedCategories.map((category) => (
                        <Badge
                            key={category}
                            variant="secondary"
                            className="cursor-pointer hover:bg-red-100"
                            onClick={() => onCategoryToggle(category)}
                        >
                            {category} ✕
                        </Badge>
                    ))}
                    {showNewOnly && (
                        <Badge
                            variant="secondary"
                            className="cursor-pointer hover:bg-red-100 bg-green-100 text-green-800"
                            onClick={onToggleNewOnly}
                        >
                            <Sparkles className="w-3 h-3 ml-1" />
                            חדשים מהשבוע ✕
                        </Badge>
                    )}
                </div>
            )}
        </div>
    );
}