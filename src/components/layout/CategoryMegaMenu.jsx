import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Drawer } from 'vaul';
import { 
    Briefcase, HeartPulse, Home, Hammer, Car, Utensils, Music, 
    GraduationCap, Laptop, ShoppingCart, LayoutGrid, Truck,
    X, ChevronLeft, Search, ArrowUpLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from "@/lib/utils";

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

    // ------------------------------------------------------------------
    // DESKTOP: Elegant Dropdown (Opens DOWN from header)
    // ------------------------------------------------------------------
    if (!isFloating) {
        return (
            <motion.div 
                className="hidden md:block absolute top-full right-0 mt-2 w-[800px] bg-white/95 backdrop-blur-xl border border-white/20 shadow-2xl rounded-2xl z-50 overflow-hidden"
                initial={{ opacity: 0, y: -10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
                transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
            >
                <div className="p-6 bg-gradient-to-b from-white to-slate-50/50">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                            <span className="bg-teal-100/50 p-2 rounded-lg text-teal-700">
                                <LayoutGrid className="w-5 h-5" />
                            </span>
                            קטגוריות מובילות
                        </h3>
                    </div>
                    
                    <div className="grid grid-cols-4 gap-4">
                        {categories.map((category, idx) => {
                            const Icon = getIconForCategory(category);
                            return (
                                <motion.button
                                    key={category}
                                    onClick={() => handleCategoryClick(category)}
                                    className="group relative flex items-center gap-3 p-3 rounded-xl hover:bg-white hover:shadow-lg hover:shadow-slate-200/50 border border-transparent hover:border-slate-100 transition-all duration-300"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.03 }}
                                >
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 group-hover:bg-teal-500 group-hover:text-white transition-all duration-300">
                                        <Icon className="h-5 w-5" />
                                    </div>
                                    <span className="text-sm font-medium text-slate-600 group-hover:text-slate-900 transition-colors text-right line-clamp-2">
                                        {category}
                                    </span>
                                </motion.button>
                            );
                        })}
                    </div>
                </div>
            </motion.div>
        );
    }

    // ------------------------------------------------------------------
    // MOBILE: Vaul Drawer (Native iOS feel, opens from BOTTOM)
    // ------------------------------------------------------------------
    return (
        <Drawer.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <Drawer.Portal>
                <Drawer.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50" />
                <Drawer.Content className="bg-white flex flex-col rounded-t-[32px] mt-24 h-[85vh] fixed bottom-0 left-0 right-0 z-50 outline-none">
                    {/* Handle Indicator */}
                    <div className="mx-auto w-12 h-1.5 flex-shrink-0 rounded-full bg-slate-200 mt-4 mb-2" />
                    
                    {/* Header */}
                    <div className="px-6 pb-4 border-b border-slate-50 flex items-center justify-between">
                        <div>
                            <h2 className="text-2xl font-black text-slate-900 tracking-tight">קטגוריות</h2>
                            <p className="text-slate-500 text-sm">בחרו קטגוריה לסינון העסקים</p>
                        </div>
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={onClose}
                            className="bg-slate-100 text-slate-500 rounded-full hover:bg-slate-200"
                        >
                            <X className="w-5 h-5" />
                        </Button>
                    </div>

                    {/* Content - Scrollable */}
                    <div className="flex-1 overflow-y-auto p-4 scrollbar-hide">
                        <div className="grid grid-cols-1 gap-3 pb-8">
                            {categories.map((category, idx) => {
                                const Icon = getIconForCategory(category);
                                return (
                                    <motion.button
                                        key={category}
                                        onClick={() => handleCategoryClick(category)}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: idx * 0.03 }}
                                        className="flex items-center p-4 bg-slate-50 border border-slate-100 rounded-2xl active:scale-[0.98] active:bg-slate-100 transition-all duration-200"
                                    >
                                        <div className="h-12 w-12 rounded-xl bg-white shadow-sm flex items-center justify-center text-teal-600 mr-4 ml-4">
                                            <Icon className="w-6 h-6" />
                                        </div>
                                        <div className="flex-1 text-right">
                                            <span className="block text-lg font-bold text-slate-900">{category}</span>
                                            <span className="text-xs text-slate-400">עסקים נבחרים</span>
                                        </div>
                                        <div className="h-8 w-8 rounded-full bg-white flex items-center justify-center text-slate-300">
                                            <ChevronLeft className="w-5 h-5" />
                                        </div>
                                    </motion.button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Footer / Search Button */}
                    <div className="p-4 border-t border-slate-100 bg-white pb-8">
                         <Button 
                            onClick={() => {
                                onClose();
                                navigate(createPageUrl("Search"));
                            }}
                            className="w-full h-14 text-lg font-bold bg-slate-900 text-white rounded-2xl hover:bg-slate-800 shadow-lg shadow-slate-200"
                        >
                            <Search className="w-5 h-5 ml-2" />
                            חיפוש מתקדם
                        </Button>
                    </div>
                </Drawer.Content>
            </Drawer.Portal>
        </Drawer.Root>
    );
}