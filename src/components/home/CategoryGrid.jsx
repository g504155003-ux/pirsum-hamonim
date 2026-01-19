import React from 'react';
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
  MoreHorizontal
} from 'lucide-react';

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

    // Find first matching key
    const key = Object.keys(map).find(k => categoryName.includes(k));
    return key ? map[key] : Briefcase;
};

export default function CategoryGrid({ categories, onCategoryClick, selectedCategories }) {
    if (!categories || categories.length === 0) return null;

    // Take top 11 categories + "More" if needed, or just display all if reasonable count
    const displayCategories = categories.length > 12 ? categories.slice(0, 11) : categories;
    const hasMore = categories.length > 12;

    return (
        <section className="py-12 bg-slate-50 border-b border-slate-100">
            <div className="container mx-auto px-4">
                <div className="flex justify-between items-end mb-8">
                    <h2 className="text-2xl font-bold text-slate-900">קטגוריות מובילות</h2>
                    {hasMore && <button className="text-teal-600 font-bold text-sm hover:underline">הצג הכל</button>}
                </div>
                
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {displayCategories.map((category) => {
                        const Icon = getIconForCategory(category);
                        const isSelected = selectedCategories.includes(category);
                        
                        return (
                            <motion.button
                                key={category}
                                onClick={() => onCategoryClick(category)}
                                whileHover={{ y: -5 }}
                                whileTap={{ scale: 0.95 }}
                                className={`
                                    flex flex-col items-center justify-center p-6 rounded-2xl transition-all duration-300
                                    ${isSelected 
                                        ? 'bg-slate-900 text-white shadow-xl shadow-slate-900/20' 
                                        : 'bg-white text-slate-600 hover:text-teal-600 hover:shadow-lg border border-slate-100'
                                    }
                                `}
                            >
                                <div className={`
                                    p-3 rounded-xl mb-3 transition-colors
                                    ${isSelected ? 'bg-white/10 text-teal-300' : 'bg-slate-50 text-slate-400 group-hover:text-teal-600'}
                                `}>
                                    <Icon className="w-6 h-6" />
                                </div>
                                <span className="font-bold text-sm text-center line-clamp-1">{category}</span>
                            </motion.button>
                        );
                    })}
                    
                    {hasMore && (
                        <motion.button
                             whileHover={{ y: -5 }}
                             className="flex flex-col items-center justify-center p-6 rounded-2xl bg-white text-slate-600 hover:text-teal-600 hover:shadow-lg border border-slate-100 transition-all"
                        >
                            <div className="p-3 rounded-xl mb-3 bg-slate-50 text-slate-400">
                                <MoreHorizontal className="w-6 h-6" />
                            </div>
                            <span className="font-bold text-sm">עוד...</span>
                        </motion.button>
                    )}
                </div>
            </div>
        </section>
    );
}