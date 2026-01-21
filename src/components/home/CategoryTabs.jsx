import React, { useRef, useEffect } from 'react';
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
  Sparkles
} from 'lucide-react';
import { cn } from "@/lib/utils";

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

    // Initial scroll to active tab
    useEffect(() => {
        if (selectedCategory && scrollRef.current) {
            // Simple logic to scroll, could be improved to center the active element
        }
    }, [selectedCategory]);

    const tabs = categories;

    return (
        <div className="sticky top-16 md:top-20 z-30 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-sm">
            <div className="container mx-auto px-4">
                <div 
                    ref={scrollRef}
                    className="flex items-center gap-2 overflow-x-auto py-4 scrollbar-hide no-scrollbar mask-linear-fade"
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                >
                    {/* Featured / Home Tab */}
                    <button
                        onClick={() => onSelect(null)}
                        className={cn(
                            "relative flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-all duration-300 flex-shrink-0",
                            !selectedCategory 
                                ? "text-white" 
                                : "text-slate-600 hover:text-teal-600 hover:bg-slate-50"
                        )}
                    >
                        {!selectedCategory && (
                            <motion.div
                                layoutId="activeTab"
                                className="absolute inset-0 bg-slate-900 rounded-full"
                                initial={false}
                                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                            />
                        )}
                        <span className="relative z-10 flex items-center gap-2">
                            <Sparkles className={cn("w-4 h-4", !selectedCategory ? "text-teal-400" : "opacity-70")} />
                            מומלצים
                        </span>
                    </button>

                    {/* All Businesses Tab */}
                    <button
                        onClick={() => onSelect('all')}
                        className={cn(
                            "relative flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-all duration-300 flex-shrink-0",
                            selectedCategory === 'all'
                                ? "text-white" 
                                : "text-slate-600 hover:text-teal-600 hover:bg-slate-50"
                        )}
                    >
                        {selectedCategory === 'all' && (
                            <motion.div
                                layoutId="activeTab"
                                className="absolute inset-0 bg-slate-900 rounded-full"
                                initial={false}
                                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                            />
                        )}
                        <span className="relative z-10 flex items-center gap-2">
                            <LayoutGrid className={cn("w-4 h-4", selectedCategory === 'all' ? "text-teal-400" : "opacity-70")} />
                            כל העסקים
                        </span>
                    </button>

                    {tabs.map((tab) => {
                        const isSelected = selectedCategory === tab;
                        const Icon = getIconForCategory(tab);

                        return (
                            <button
                                key={tab}
                                onClick={() => onSelect(tab)}
                                className={cn(
                                    "relative flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold whitespace-nowrap transition-all duration-300",
                                    isSelected 
                                        ? "text-white" 
                                        : "text-slate-600 hover:text-teal-600 hover:bg-slate-50"
                                )}
                            >
                                {isSelected && (
                                    <motion.div
                                        layoutId="activeTab"
                                        className="absolute inset-0 bg-slate-900 rounded-full"
                                        initial={false}
                                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                                    />
                                )}
                                <span className="relative z-10 flex items-center gap-2">
                                    <Icon className={cn("w-4 h-4", isSelected ? "text-teal-400" : "opacity-70")} />
                                    {tab}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}