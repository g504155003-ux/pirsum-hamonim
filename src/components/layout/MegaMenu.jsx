import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { 
    Briefcase, HeartPulse, Home, Wrench, Car, Utensils, Music, 
    GraduationCap, Laptop, ShoppingCart, LayoutGrid, Hammer, Truck,
    Search, ArrowLeft, Map, Sparkles, ChevronLeft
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
    const key = Object.keys(map).find(k => categoryName?.includes(k));
    return key ? map[key] : Briefcase;
};

const isBusinessActive = (b) => {
    if (!b.is_active) return false;
    if (!b.current_month_start_date) return (b.total_recipients_sent || 0) > 0;
    const end = addDays(new Date(b.current_month_start_date), 30 + Math.floor((b.saved_recipients_for_next_month || 0) / 7) * 30);
    return differenceInDays(end, new Date()) > 0;
};

export default function MegaMenu() {
    // mainCategoryMap: { [mainCat]: Set<subCat> }
    const [mainCategoryMap, setMainCategoryMap] = useState({});
    const [isOpen, setIsOpen] = useState(false);
    const [hoveredMain, setHoveredMain] = useState(null);
    const menuRef = useRef(null);
    const triggerRef = useRef(null);
    const navigate = useNavigate();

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
        const fetchData = async () => {
            try {
                const businesses = await base44.entities.Business.filter({ is_active: true }, undefined, 1000);
                const map = {};
                businesses.filter(isBusinessActive).forEach(b => {
                    const main = b.main_category?.trim();
                    if (!main) return;
                    if (!map[main]) map[main] = new Set();
                    (b.categories || []).forEach(cat => {
                        const c = cat?.trim();
                        if (c && c !== main) map[main].add(c);
                    });
                });
                setMainCategoryMap(map);
                const keys = Object.keys(map).sort();
                if (keys.length > 0) setHoveredMain(keys[0]);
            } catch (e) {
                console.error(e);
            }
        };
        fetchData();
    }, []);

    const mainCategories = Object.keys(mainCategoryMap).sort();
    const subCategories = hoveredMain ? Array.from(mainCategoryMap[hoveredMain] || []).sort() : [];

    const handleMainClick = (cat) => {
        setIsOpen(false);
        navigate(`${createPageUrl("Home")}?category=${encodeURIComponent(cat)}`);
    };

    const handleSubClick = (cat) => {
        setIsOpen(false);
        navigate(`${createPageUrl("Home")}?category=${encodeURIComponent(cat)}`);
    };

    // Split into columns
    const columns = [[], [], []];
    mainCategories.forEach((cat, i) => columns[i % 3].push(cat));

    return (
        <div className="relative" dir="rtl" style={{ position: 'static' }}>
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
                        className="fixed mt-3 z-[999] w-[800px] rounded-2xl overflow-hidden shadow-2xl border border-slate-100"
                        style={{
                            top: triggerRef.current ? triggerRef.current.getBoundingClientRect().bottom + 12 : 80,
                            left: 'calc(50vw - 400px)',
                            right: 'auto',
                            transform: 'none',
                            boxShadow: '0 25px 60px -12px rgba(0,0,0,0.18)'
                        }}
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-l from-slate-900 to-slate-800 px-6 py-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="bg-teal-500/20 p-2 rounded-lg">
                                    <LayoutGrid className="w-4 h-4 text-teal-400" />
                                </div>
                                <div>
                                    <p className="text-white font-bold text-sm">כל הקטגוריות</p>
                                    <p className="text-slate-400 text-xs">{mainCategories.length} קטגוריות ראשיות</p>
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

                        {/* Body: שמאל = ראשיות, ימין = משניות */}
                        <div className="flex bg-white" style={{ minHeight: 340 }}>
                            {/* רשימת קטגוריות ראשיות */}
                            <div className="w-52 flex-shrink-0 bg-slate-50 border-l border-slate-100 p-3 overflow-y-auto" style={{ maxHeight: 380 }}>
                                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold px-2 mb-2">קטגוריות ראשיות</p>
                                {mainCategories.map(cat => {
                                    const Icon = getIconForCategory(cat);
                                    const subCount = mainCategoryMap[cat]?.size || 0;
                                    return (
                                        <button
                                            key={cat}
                                            onMouseEnter={() => setHoveredMain(cat)}
                                            onClick={() => handleMainClick(cat)}
                                            className={`w-full flex items-center justify-between gap-2 px-2 py-2 rounded-lg text-xs font-medium transition-all duration-150 text-right ${
                                                hoveredMain === cat
                                                    ? 'bg-teal-600 text-white shadow-sm'
                                                    : 'text-slate-600 hover:bg-white hover:text-teal-700 hover:shadow-sm'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                                                <span className="truncate">{cat}</span>
                                            </div>
                                            <div className="flex items-center gap-1 flex-shrink-0">
                                                {subCount > 0 && (
                                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${hoveredMain === cat ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-500'}`}>
                                                        {subCount}
                                                    </span>
                                                )}
                                                <ChevronLeft className="w-3 h-3 opacity-50" />
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* קטגוריות משניות של הקטגוריה הראשית שמרחפים עליה */}
                            <div className="flex-1 p-5 overflow-y-auto" style={{ maxHeight: 380 }}>
                                {hoveredMain ? (
                                    <>
                                        <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-1">
                                            תחת: <span className="text-teal-600 normal-case">{hoveredMain}</span>
                                        </p>
                                        <button
                                            onClick={() => handleMainClick(hoveredMain)}
                                            className="mb-3 text-xs text-teal-600 hover:text-teal-800 font-semibold flex items-center gap-1 hover:underline"
                                        >
                                            <ArrowLeft className="w-3 h-3" />
                                            הצג כל העסקים תחת "{hoveredMain}"
                                        </button>
                                        {subCategories.length > 0 ? (
                                            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                                                {subCategories.map(sub => {
                                                    const Icon = getIconForCategory(sub);
                                                    return (
                                                        <button
                                                            key={sub}
                                                            onClick={() => handleSubClick(sub)}
                                                            className="group flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-teal-50 transition-all duration-150 text-right w-full"
                                                        >
                                                            <div className="w-6 h-6 flex items-center justify-center rounded-md bg-slate-100 text-slate-400 group-hover:bg-teal-100 group-hover:text-teal-600 transition-all flex-shrink-0">
                                                                <Icon className="w-3 h-3" />
                                                            </div>
                                                            <span className="text-xs text-slate-600 group-hover:text-teal-700 font-medium truncate transition-colors">
                                                                {sub}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <p className="text-xs text-slate-400 mt-4">אין קטגוריות משניות לקטגוריה זו</p>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-xs text-slate-400 mt-8 text-center">רחף על קטגוריה ראשית לצפייה בתתי הקטגוריות</p>
                                )}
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