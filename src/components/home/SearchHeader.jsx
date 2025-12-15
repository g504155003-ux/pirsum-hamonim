import React from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Badge } from '@/components/ui/badge';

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
    onCategoryToggle
}) {
    return (
        <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                {/* Search Input */}
                <div className="relative flex-1 max-w-md">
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
                <Select
                    value={selectedCities.length === 1 ? selectedCities[0] : "all"}
                    onValueChange={(value) => {
                        if (value === "all") {
                            selectedCities.forEach(city => onCityToggle(city));
                        } else {
                            selectedCities.forEach(city => onCityToggle(city));
                            onCityToggle(value);
                        }
                    }}
                >
                    <SelectTrigger className="w-full sm:w-48 h-12 border-gray-300 rounded-xl">
                        <SelectValue placeholder="בחר עיר" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">כל הערים</SelectItem>
                        {cities.map((city) => (
                            <SelectItem key={city} value={city}>
                                {city}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {/* Categories Filter */}
                <Select
                    value={selectedCategories.length === 1 ? selectedCategories[0] : "all"}
                    onValueChange={(value) => {
                        if (value === "all") {
                            selectedCategories.forEach(cat => onCategoryToggle(cat));
                        } else {
                            selectedCategories.forEach(cat => onCategoryToggle(cat));
                            onCategoryToggle(value);
                        }
                    }}
                >
                    <SelectTrigger className="w-full sm:w-48 h-12 border-gray-300 rounded-xl">
                        <SelectValue placeholder="בחר קטגוריה" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">כל הקטגוריות</SelectItem>
                        {categories.map((category) => (
                            <SelectItem key={category} value={category}>
                                {category}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {/* Sort Dropdown */}
                <Select value={sortOption} onValueChange={onSortChange}>
                    <SelectTrigger className="w-full sm:w-48 h-12 border-gray-300 rounded-xl">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="recipients">פופולריות</SelectItem>
                        <SelectItem value="newest">חדשים</SelectItem>
                        <SelectItem value="most_viewed">נצפים ביותר</SelectItem>
                        <SelectItem value="with_recommendations">עסקים עם המלצות</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            
            {/* Active Filters Display */}
            {(selectedCities.length > 0 || selectedCategories.length > 0) && (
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
                </div>
            )}
        </div>
    );
}