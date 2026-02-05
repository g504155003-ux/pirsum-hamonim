import React, { useRef, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Briefcase, 
  ShoppingCart, 
  Wrench, 
  Home, 
  HeartPulse, 
  GraduationCap, 
  Car, 
  Utensils,
  Laptop,
  Music,
  LayoutGrid,
  Sparkles,
  Search,
  Filter,
  X
} from 'lucide-react';
import { cn } from "@/lib/utils";
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

// Map categories to icons
const getIconForCategory = (categoryName) => {
    const map = {
        'בריאות': HeartPulse,
        'רפואה': HeartPulse,
        'בניה': Home,
        'נדל"ן': Home,
        'שיפוצים': Wrench,
        'רכב': Car,
        'הסעות': Car,
        'מזון': Utensils,
        'אוכל': Utensils,
        'אירועים': Music,
        'לימודים': GraduationCap,
        'מחשבים': Laptop,
        'דיגיטל': Laptop,
        'קניות': ShoppingCart,
        'שירותי משרד': Briefcase,
    };

    const key = Object.keys(map).find(k => categoryName.includes(k));
    return key ? map[key] : Briefcase;
};

export default function CategoryTabs({ categories, selectedCategory, onSelect }) {
    const scrollRef = useRef(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isSearchFocused, setIsSearchFocused] = useState(false);
    const navigate = useNavigate();

    // Initial scroll to active tab
    useEffect(() => {
        if (selectedCategory && scrollRef.current) {
            // Simple logic to scroll, could be improved to center the active element
        }
    }, [selectedCategory]);

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchTerm.trim()) {
            navigate(`${createPageUrl("Search")}?q=${encodeURIComponent(searchTerm)}`);
        }
    };

    const tabs = categories;

    return (
        <div className="sticky top-16 md:top-20 z-30 bg-white/90 backdrop-blur-xl border-b border-slate-100 shadow-sm transition-all duration-300">
            <div className="container mx-auto px-4">
                <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 py-3">
                    
                    {/* Search Bar - Responsive */}
                    <div className={cn(
                        "relative transition-all duration-300 ease-in-out z-20 flex-shrink-0",
                        isSearchFocused ? "w-full md:w-80" : "w-full md:w-64"
                    )}>
                        <form onSubmit={handleSearch} className="relative">
                            <Input
                                type="text"
                                placeholder="חיפוש עסק, תחום או עיר..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onFocus={() => setIsSearchFocused(true)}
                                onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                                className="w-full pr-10 pl-4 h-10 rounded-full border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-teal-500 focus:border-transparent transition-all shadow-sm"
                            />
                            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            {searchTerm && (
                                <button 
                                    type="button"
                                    onClick={() => setSearchTerm('')}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            )}
                        </form>
                    </div>

                    {/* Divider on Desktop */}
                    <div className="hidden md:block w-px h-6 bg-slate-200 mx-1 flex-shrink-0" />

                    {/* Categories Scroll Area */}
                    <div 
                        ref={scrollRef}
                        className="flex-1 flex items-center gap-2 overflow-x-auto py-1 scrollbar-hide no-scrollbar mask-linear-fade -mx-4 px-4 md:mx-0 md:px-0"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                        {/* Featured / Home Tab */}
                        <button
                            onClick={() => onSelect(null)}
                            className={cn(
                                "relative flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all duration-300 flex-shrink-0 border",
                                !selectedCategory 
                                    ? "bg-slate-900 text-white border-slate-900 shadow-md" 
                                    : "bg-white text-slate-600 border-slate-200 hover:border-teal-500 hover:text-teal-600"
                            )}
                        >
                            <Sparkles className={cn("w-4 h-4", !selectedCategory ? "text-teal-400" : "opacity-70")} />
                            <span>מומלצים</span>
                        </button>

                        {/* All Businesses Tab */}
                        <button
                            onClick={() => onSelect('all')}
                            className={cn(
                                "relative flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all duration-300 flex-shrink-0 border",
                                selectedCategory === 'all'
                                    ? "bg-slate-900 text-white border-slate-900 shadow-md" 
                                    : "bg-white text-slate-600 border-slate-200 hover:border-teal-500 hover:text-teal-600"
                            )}
                        >
                            <LayoutGrid className={cn("w-4 h-4", selectedCategory === 'all' ? "text-teal-400" : "opacity-70")} />
                            <span>כל העסקים</span>
                        </button>

                        {tabs.map((tab) => {
                            const isSelected = selectedCategory === tab;
                            const Icon = getIconForCategory(tab);

                            return (
                                <button
                                    key={tab}
                                    onClick={() => onSelect(tab)}
                                    className={cn(
                                        "relative flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all duration-300 flex-shrink-0 border",
                                        isSelected 
                                            ? "bg-slate-900 text-white border-slate-900 shadow-md" 
                                            : "bg-white text-slate-600 border-slate-200 hover:border-teal-500 hover:text-teal-600"
                                    )}
                                >
                                    <Icon className={cn("w-4 h-4", isSelected ? "text-teal-400" : "opacity-70")} />
                                    <span>{tab}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}