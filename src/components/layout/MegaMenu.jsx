import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { 
    Briefcase, HeartPulse, Home, Wrench, Car, Utensils, Music, 
    GraduationCap, Laptop, ShoppingCart, LayoutGrid, Hammer, Truck,
    Search, ChevronLeft, Sparkles, ArrowLeft, Map
} from 'lucide-react';
import { differenceInDays, addDays } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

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

export default function MegaMenu() {
    const [categories, setCategories] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [hoveredCategory, setHoveredCategory] = useState(null);
    const menuRef = useRef(null);
    const triggerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (
                menuRef.current && !menuRef.current.contains(e.target) &&
                triggerRef.current && !triggerRef.current.contains(e.target)
            ) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const businesses = await base44.entities.Business.filter({ is_active: true }, undefined, 1000);
                const isActive = (b) => {
                    if (!b.is_active) return false;
                    if (!b.current_month_start_date) return (b.total_recipients_sent || 0) > 0;
                    const end = addDays(new Date(b.current_month_start_date), 30 + Math.floor((b.saved_recipients_for_next_month || 0) / 7) * 30);
                    return differenceInDays(end, new Date()) > 0;
                };
                const categorySet = new Set();
                businesses.filter(isActive).forEach(b => {
                    (b.categories || []).forEach(cat => { if (cat) categorySet.add(cat.trim()); });
                });
                const unique = Array.from(categorySet).sort();
                if (unique.length > 0) {
                    setCategories(unique);
                    setHoveredCategory(unique[0]);
                } else {
                    const cats = await base44.entities.Category.list();
                    const names = (cats || []).map(c => c.name).sort();
                    setCategories(names);
                    if (names.length > 0) setHoveredCategory(names[0]);
                }
            } catch (e) {
                console.error(e);
            }
        };
        fetchCategories();
    }, []);

    const columns = [[], [], []];
    categories.forEach((cat, i) => columns[i % 3].push(cat));

    return (
        <div className="relative" dir="rtl" style={{ position: 'static' }}>
            {/* Trigger */}
            <button
                ref={triggerRef}
                onClick={() => setIsOpen(v => !v)}
                className={`group inline-flex h-10 items-center gap-2 rounded-lg px-3 py-2 text-base font-medium transition-all duration-200 ${
                    isOpen 
                        ? 'bg-teal-50 text-teal-700' 
                        : 'text-slate-600 hover:text-teal-600 hover:bg-teal-50'
                }`}
            >
                <LayoutGrid className="w-4 h-4" />
                קטגוריות
                <motion.div
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="w-3.5 h-3.5 opacity-50"
                >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M6 9l6 6 6-6" />
                    </svg>
                </motion.div>
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        ref={menuRef}
                        initial={{ opacity: 0, y: 12, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.97 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="fixed mt-3 z-[999] w-[760px] rounded-2xl overflow-hidden shadow-2xl border border-slate-100"
                        style={{ top: triggerRef.current ? triggerRef.current.getBoundingClientRect().bottom + 12 : 80, left: 'calc(50vw - 380px)', right: 'auto', transform: 'none', boxShadow: '0 25px 60px -12px rgba(0,0,0,0.18)' }}

                    >
                        {/* Header */}
                        <div className="bg-gradient-to-l from-slate-900 to-slate-800 px-6 py-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="bg-teal-500/20 p-2 rounded-lg">
                                    <LayoutGrid className="w-4 h-4 text-teal-400" />
                                </div>
                                <div>
                                    <p className="text-white font-bold text-sm">כל הקטגוריות</p>
                                    <p className="text-slate-400 text-xs">{categories.length} קטגוריות פעילות</p>
                                </div>
                            </div>
                            <Link
                                to={createPageUrl("AgentSearch")}
                                onClick={() => setIsOpen(false)}
                                className="flex items-center gap-2 text-xs text-slate-300 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-all"
                            >
                                <Search className="w-3.5 h-3.5" />
                                חיפוש חכם 🤖
                            </Link>
                        </div>

                        {/* Body */}
                        <div className="flex bg-white" style={{ minHeight: 340 }}>
                            {/* Left sidebar - featured */}
                            <div className="w-44 flex-shrink-0 bg-slate-50 border-l border-slate-100 p-3 flex flex-col gap-1">
                                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold px-2 mb-2">מובילים</p>
                                {categories.slice(0, 8).map(cat => {
                                    const Icon = getIconForCategory(cat);
                                    return (
                                        <Link
                                            key={`side-${cat}`}
                                            to={`${createPageUrl("Home")}?category=${encodeURIComponent(cat)}`}
                                            onClick={() => setIsOpen(false)}
                                            onMouseEnter={() => setHoveredCategory(cat)}
                                            className={`flex items-center gap-2 px-2 py-2 rounded-lg text-xs font-medium transition-all duration-150 ${
                                                hoveredCategory === cat
                                                    ? 'bg-teal-600 text-white shadow-sm'
                                                    : 'text-slate-600 hover:bg-white hover:text-teal-700 hover:shadow-sm'
                                            }`}
                                        >
                                            <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                                            <span className="truncate">{cat}</span>
                                        </Link>
                                    );
                                })}
                            </div>

                            {/* Main grid */}
                            <div className="flex-1 p-5 overflow-y-auto" style={{ maxHeight: 380 }}>
                                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-3">כל הקטגוריות</p>
                                <div className="grid grid-cols-3 gap-x-4 gap-y-0.5">
                                    {categories.map(cat => {
                                        const Icon = getIconForCategory(cat);
                                        return (
                                            <Link
                                                key={cat}
                                                to={`${createPageUrl("Home")}?category=${encodeURIComponent(cat)}`}
                                                onClick={() => setIsOpen(false)}
                                                onMouseEnter={() => setHoveredCategory(cat)}
                                                className="group flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-teal-50 transition-all duration-150"
                                            >
                                                <div className="w-6 h-6 flex items-center justify-center rounded-md bg-slate-100 text-slate-400 group-hover:bg-teal-100 group-hover:text-teal-600 transition-all flex-shrink-0">
                                                    <Icon className="w-3 h-3" />
                                                </div>
                                                <span className="text-xs text-slate-600 group-hover:text-teal-700 font-medium truncate transition-colors">
                                                    {cat}
                                                </span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="bg-gradient-to-l from-teal-600 to-teal-700 px-6 py-3 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Sparkles className="w-3.5 h-3.5 text-teal-200" />
                                <span className="text-teal-100 text-xs">מצא את העסק המושלם עבורך</span>
                            </div>
                            <div className="flex items-center gap-4">
                                <Link
                                    to={createPageUrl("BusinessMap")}
                                    onClick={() => setIsOpen(false)}
                                    className="flex items-center gap-1.5 text-xs font-bold text-white hover:text-teal-100 transition-colors"
                                >
                                    <Map className="w-3.5 h-3.5" />
                                    עסקים במפה
                                </Link>
                                <Link
                                    to={createPageUrl("Search")}
                                    onClick={() => setIsOpen(false)}
                                    className="flex items-center gap-1.5 text-xs font-bold text-white hover:text-teal-100 transition-colors"
                                >
                                    לכל העסקים
                                    <ArrowLeft className="w-3.5 h-3.5" />
                                </Link>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}