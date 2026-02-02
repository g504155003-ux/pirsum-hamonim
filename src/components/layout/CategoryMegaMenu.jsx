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

    // Desktop Mega Menu (Dropdown)
    if (!isFloating) {
        // Group categories by first letter
        const groupedCategories = categories.reduce((acc, cat) => {
            const letter = cat.charAt(0);
            if (!acc[letter]) acc[letter] = [];
            acc[letter].push(cat);
            return acc;
        }, {});

        return (
            <div className="hidden md:block absolute top-full left-0 right-0 bg-white border-b border-slate-100 shadow-2xl z-50 mt-0">
                <div className="container mx-auto px-8 py-6">
                    <div className="grid grid-cols-5 lg:grid-cols-6 gap-2">
                        {categories.map((category) => {
                            const Icon = getIconForCategory(category);
                            return (
                                <button
                                    key={category}
                                    onClick={() => handleCategoryClick(category)}
                                    className="group flex flex-col items-center gap-2 p-3 rounded-lg hover:bg-teal-50 border border-transparent hover:border-teal-200 transition-all duration-200"
                                >
                                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-400 group-hover:border-teal-200 group-hover:bg-teal-50 group-hover:text-teal-600 transition-all shadow-sm group-hover:shadow-md">
                                        <Icon className="h-5 w-5" />
                                    </div>
                                    <span className="text-xs font-semibold text-slate-700 group-hover:text-teal-700 transition-colors text-center line-clamp-2 leading-tight">
                                        {category}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        );
    }

    // Mobile/Floating Menu
    return (
        <>
            {isOpen && (
                <div className="fixed inset-0 bg-black/30 z-40 md:hidden" onClick={onClose} />
            )}
            <div
                className={`fixed md:hidden bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl shadow-2xl transition-transform duration-300 ${
                    isOpen ? 'translate-y-0' : 'translate-y-full'
                }`}
                style={{ maxHeight: '80vh' }}
            >
                <div className="sticky top-0 bg-white border-b border-slate-100 p-4 flex items-center justify-between rounded-t-3xl">
                    <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                        <span className="bg-teal-50 p-2 rounded-lg text-teal-600">
                            <LayoutGrid className="w-5 h-5" />
                        </span>
                        קטגוריות
                    </h3>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        className="text-slate-500 hover:text-slate-900"
                    >
                        <X className="w-5 h-5" />
                    </Button>
                </div>

                <ScrollArea className="w-full" style={{ maxHeight: 'calc(80vh - 70px)' }}>
                    <div className="p-4 space-y-2">
                        {categories.map((category) => {
                            const Icon = getIconForCategory(category);
                            return (
                                <button
                                    key={category}
                                    onClick={() => handleCategoryClick(category)}
                                    className="w-full group flex items-center justify-between p-4 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-all duration-200"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-slate-100 text-slate-400 group-hover:border-teal-100 group-hover:bg-teal-50 group-hover:text-teal-600 transition-all shadow-sm">
                                            <Icon className="h-5 w-5" />
                                        </div>
                                        <span className="text-sm font-bold text-slate-700 group-hover:text-teal-700 transition-colors">
                                            {category}
                                        </span>
                                    </div>
                                    <ChevronLeft className="w-4 h-4 text-slate-300 group-hover:text-teal-400 transition-colors" />
                                </button>
                            );
                        })}
                    </div>
                </ScrollArea>
            </div>
        </>
    );
}