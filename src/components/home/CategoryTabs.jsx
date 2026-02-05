import React, { useState } from 'react';
import { 
  Search,
  X,
  MapPin,
  ListFilter,
  ArrowUpDown
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function CategoryTabs({ 
    categories, 
    cities,
    selectedCategory, 
    selectedCity,
    sortBy,
    onSelectCategory,
    onSelectCity,
    onSortChange
}) {
    const [searchTerm, setSearchTerm] = useState('');
    const navigate = useNavigate();

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchTerm.trim()) {
            navigate(`${createPageUrl("Search")}?q=${encodeURIComponent(searchTerm)}`);
        }
    };

    const hasActiveFilters = selectedCategory || selectedCity;

    const clearFilters = () => {
        onSelectCategory(null);
        onSelectCity(null);
        setSearchTerm('');
    };

    return (
        <div className="sticky top-16 md:top-20 z-30 bg-white/95 backdrop-blur-xl border-b border-slate-200/60 shadow-sm transition-all duration-300 supports-[backdrop-filter]:bg-white/80">
            <div className="container mx-auto px-4 py-4">
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-4">
                    
                    {/* Search Bar */}
                    <div className="relative flex-grow lg:flex-grow-0 lg:w-1/4">
                        <form onSubmit={handleSearch} className="relative">
                            <Input
                                type="text"
                                placeholder="חיפוש עסק..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pr-11 pl-5 h-11 rounded-full border-slate-200 bg-white focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all shadow-sm hover:shadow-md hover:border-teal-200 text-base"
                            />
                            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        </form>
                    </div>

                    {/* Filters Group */}
                    <div className="flex flex-1 gap-3 overflow-x-auto py-3 lg:py-0 px-1 scrollbar-hide items-center">
                        
                        {/* Category Select */}
                        <Select 
                            value={selectedCategory || "all"} 
                            onValueChange={(val) => onSelectCategory(val === "all" ? null : val)}
                        >
                            <SelectTrigger 
                                className={`w-[160px] h-11 rounded-full transition-all duration-200 shadow-sm hover:shadow-md text-right ${
                                    selectedCategory 
                                        ? 'border-teal-500 bg-teal-50 text-teal-900 font-bold ring-2 ring-teal-100' 
                                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:border-teal-200'
                                }`}
                                dir="rtl"
                            >
                                <div className="flex items-center gap-2 truncate w-full">
                                    <ListFilter className="w-4 h-4 text-slate-500 flex-shrink-0" />
                                    <span className="truncate flex-1 text-right block">{selectedCategory || "כל הקטגוריות"}</span>
                                </div>
                            </SelectTrigger>
                            <SelectContent align="end" dir="rtl" sideOffset={5} position="popper">
                                <SelectItem value="all">כל הקטגוריות</SelectItem>
                                {categories.map(cat => (
                                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* City Select */}
                        <Select 
                            value={selectedCity || "all"} 
                            onValueChange={(val) => onSelectCity(val === "all" ? null : val)}
                        >
                            <SelectTrigger 
                                className={`w-[140px] h-11 rounded-full transition-all duration-200 shadow-sm hover:shadow-md text-right ${
                                    selectedCity 
                                        ? 'border-teal-500 bg-teal-50 text-teal-900 font-bold ring-2 ring-teal-100' 
                                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:border-teal-200'
                                }`}
                                dir="rtl"
                            >
                                <div className="flex items-center gap-2 truncate w-full">
                                    <MapPin className="w-4 h-4 text-slate-500 flex-shrink-0" />
                                    <span className="truncate flex-1 text-right block">{selectedCity || "כל הארץ"}</span>
                                </div>
                            </SelectTrigger>
                            <SelectContent align="end" dir="rtl" sideOffset={5} position="popper">
                                <SelectItem value="all">כל הארץ</SelectItem>
                                {cities.map(city => (
                                    <SelectItem key={city} value={city}>{city}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* Sort Select */}
                        <Select 
                            value={sortBy || "recommended"} 
                            onValueChange={onSortChange}
                        >
                            <SelectTrigger className="w-[150px] h-11 rounded-full border-slate-200 bg-white hover:bg-slate-50 shadow-sm hover:shadow-md text-right transition-all duration-200 hover:border-teal-200 text-slate-600" dir="rtl">
                                <div className="flex items-center gap-2 truncate w-full">
                                    <ArrowUpDown className="w-4 h-4 text-slate-500 flex-shrink-0" />
                                    <span className="truncate flex-1 text-right block">
                                        {sortBy === 'recommended' && 'מומלצים ביותר'}
                                        {sortBy === 'newest' && 'חדש באתר'}
                                        {sortBy === 'name' && 'לפי שם (א-ב)'}
                                    </span>
                                </div>
                            </SelectTrigger>
                            <SelectContent align="end" dir="rtl" sideOffset={5} position="popper">
                                <SelectItem value="recommended">מומלצים ביותר</SelectItem>
                                <SelectItem value="newest">חדש באתר</SelectItem>
                                <SelectItem value="name">לפי שם (א-ב)</SelectItem>
                            </SelectContent>
                        </Select>

                        {/* Clear Filters Button */}
                        {hasActiveFilters && (
                            <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={clearFilters}
                                className="h-10 w-10 rounded-xl text-slate-500 hover:text-red-500 hover:bg-red-50 shrink-0"
                            >
                                <X className="w-4 h-4" />
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}