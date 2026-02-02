import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Briefcase, HeartPulse, Home, Wrench, Car, Utensils, Music, 
    GraduationCap, Laptop, ShoppingCart, LayoutGrid, Hammer, Truck,
    ChevronLeft, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';

const getIconForCategory = (categoryName) => {
    const map = {
        'בריאות': HeartPulse, 'רפואה': HeartPulse, 'בניה': Home, 'נדל"ן': Home,
        'שיפוצים': Hammer, 'רכב': Car, 'הסעות': Truck, 'מזון': Utensils, 'אוכל': Utensils,
        'אירועים': Music, 'לימודים': GraduationCap, 'מחשבים': Laptop, 'דיגיטל': Laptop,
        'קניות': ShoppingCart, 'שירותי משרד': Briefcase,
    };
    const key = Object.keys(map).find(k => categoryName.includes(k));
    return key ? map[key] : Briefcase;
};

export default function CategoryMegaMenu({ isOpen, onClose, isFloating = false }) {
    const [categories, setCategories] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const cats = await base44.entities.Category.list();
                if (cats && cats.length > 0) {
                    setCategories(cats.map(c => c.name).sort());
                } else {
                    setCategories([
                        'שיפוצים ובניה', 'בריאות ורפואה', 'רכב ותחבורה', 'מזון וקולינריה',
                        'שירותי משרד', 'מחשבים ודיגיטל', 'אירועים ושמחות', 'לימודים וקורסים'
                    ].sort());
                }
            } catch (error) {
                console.error("Failed to fetch categories:", error);
            }
        };
        fetchCategories();
    }, []);

    const handleCategoryClick = (category) => {
        navigate(`${createPageUrl("Home")}?category=${encodeURIComponent(category)}`);
        onClose();
    };

    // Desktop Mega Menu (Dropdown from bottom with animation)
    if (!isFloating) {
        return (
            <motion.div 
                className="hidden md:block absolute bottom-full left-1/2 -translate-x-1/2 bg-white border border-slate-200 shadow-2xl rounded-2xl z-50 mb-2"
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            >
                <div className="px-8 py-6 max-w-6xl">
                    <ScrollArea className="w-full" style={{ maxHeight: '60vh' }}>
                        <div className="grid grid-cols-5 lg:grid-cols-7 gap-3 pr-4">
                            {categories.map((category, idx) => {
                                const Icon = getIconForCategory(category);
                                return (
                                    <motion.button
                                        key={category}
                                        onClick={() => handleCategoryClick(category)}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: idx * 0.02 }}
                                        whileHover={{ y: -4, scale: 1.05 }}
                                        whileTap={{ scale: 0.98 }}
                                        className="group flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-teal-50 border border-transparent hover:border-teal-200 transition-all"
                                    >
                                        <motion.div 
                                            className="flex h-12 w-12 items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-400 group-hover:border-teal-200 group-hover:bg-teal-50 group-hover:text-teal-600 transition-all shadow-sm group-hover:shadow-md"
                                            whileHover={{ scale: 1.1, rotate: 5 }}
                                        >
                                            <Icon className="h-5 w-5" />
                                        </motion.div>
                                        <span className="text-xs font-semibold text-slate-700 group-hover:text-teal-700 transition-colors text-center line-clamp-2 leading-tight">
                                            {category}
                                        </span>
                                    </motion.button>
                                );
                            })}
                        </div>
                    </ScrollArea>
                </div>

                {/* Arrow indicator pointing up */}
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-white border-b border-r border-slate-200 rotate-45"></div>
            </motion.div>
        );
    }

    // Mobile/Floating Menu
    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div 
                        className="fixed inset-0 bg-black/40 z-40"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                    />
                    <motion.div
                        className="fixed inset-0 z-50 flex items-end justify-center md:hidden"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                    >
                        <motion.div
                            className="w-full bg-white rounded-t-3xl shadow-2xl overflow-hidden"
                            initial={{ y: '100%' }}
                            animate={{ y: 0 }}
                            exit={{ y: '100%' }}
                            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                            style={{ maxHeight: '90vh' }}
                        >
                            {/* Draggable Indicator */}
                            <div className="sticky top-0 bg-white pt-3 pb-4 flex flex-col items-center border-b border-slate-100">
                                <div className="w-12 h-1 bg-slate-300 rounded-full mb-3"></div>
                                <div className="w-full px-6 flex items-center justify-between">
                                    <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                                        <span className="bg-teal-50 p-2 rounded-lg text-teal-600">
                                            <LayoutGrid className="w-5 h-5" />
                                        </span>
                                        קטגוריות
                                    </h3>
                                    <motion.button
                                        whileHover={{ scale: 1.1 }}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={onClose}
                                        className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors"
                                    >
                                        <X className="w-5 h-5" />
                                    </motion.button>
                                </div>
                            </div>

                            <ScrollArea className="w-full" style={{ maxHeight: 'calc(90vh - 80px)' }}>
                                <div className="p-4 space-y-2">
                                    {categories.map((category, idx) => {
                                        const Icon = getIconForCategory(category);
                                        return (
                                            <motion.button
                                                key={category}
                                                onClick={() => handleCategoryClick(category)}
                                                initial={{ opacity: 0, x: 20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: idx * 0.02 }}
                                                whileHover={{ x: -4 }}
                                                whileTap={{ scale: 0.98 }}
                                                className="w-full group flex items-center justify-between p-4 rounded-xl hover:bg-teal-50 border border-transparent hover:border-teal-200 transition-all"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <motion.div 
                                                        className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-400 group-hover:border-teal-200 group-hover:bg-teal-50 group-hover:text-teal-600 transition-all shadow-sm"
                                                        whileHover={{ scale: 1.1, rotate: 5 }}
                                                    >
                                                        <Icon className="h-5 w-5" />
                                                    </motion.div>
                                                    <span className="text-sm font-bold text-slate-700 group-hover:text-teal-700 transition-colors">
                                                        {category}
                                                    </span>
                                                </div>
                                                <motion.div
                                                    initial={{ x: 0 }}
                                                    whileHover={{ x: -2 }}
                                                >
                                                    <ChevronLeft className="w-4 h-4 text-slate-300 group-hover:text-teal-400 transition-colors" />
                                                </motion.div>
                                            </motion.button>
                                        );
                                    })}
                                </div>
                            </ScrollArea>
                        </motion.div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}