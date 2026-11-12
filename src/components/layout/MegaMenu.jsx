import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { getIconByKey } from '@/lib/iconMap';
import { createPageUrl } from '@/utils';
import {
    Search, ArrowLeft, Map, Sparkles, ChevronLeft, LayoutGrid
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { isBusinessSubscriptionActive } from '@/lib/businessSubscriptionUtils';

const toSlug = (name) => name.trim().replace(/\s+/g, '-');

export default function MegaMenu({ label = 'קטגוריות', triggerClassName, showIcon = true }) {
    const [isOpen, setIsOpen] = useState(false);
    const [hoveredIndex, setHoveredIndex] = useState(0);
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

    const { data: superCategoriesRaw = [] } = useQuery({
        queryKey: ['megaMenuSuperCats'],
        queryFn: () => base44.entities.SuperCategory.list('order', 50),
        staleTime: 60000,
    });

    const { data: activeBusinesses = [] } = useQuery({
        queryKey: ['megaMenuActiveBusinesses'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }, undefined, 1000),
        staleTime: 60000,
    });

    // בניית מפה של קטגוריות-על ותתי-קטגוריות שיש תחתיהן לפחות עסק פעיל אחד
    const activeSuperNames = new Set();
    const activeSubMap = {};
    activeBusinesses.filter(isBusinessSubscriptionActive).forEach(b => {
        const main = b.main_category?.trim();
        if (!main) return;
        activeSuperNames.add(main);
        const sub = b.sub_category?.trim();
        if (sub) {
            if (!activeSubMap[main]) activeSubMap[main] = new Set();
            activeSubMap[main].add(sub);
        }
    });

    // סינון: רק קטגוריות-על עם עסקים פעילים מקושרים יוצגו
    const superCategories = (superCategoriesRaw || []).filter(sc => activeSuperNames.has(sc.name.trim()));

    const handleSuperClick = (sc) => {
        setIsOpen(false);
        navigate(`/category/${toSlug(sc.name)}`);
    };

    const handleSubClick = (sc, subName) => {
        setIsOpen(false);
        navigate(`/category/${toSlug(sc.name)}/${encodeURIComponent(toSlug(subName))}`);
    };

    const safeIndex = Math.max(0, Math.min(hoveredIndex, Math.max(0, superCategories.length - 1)));
    const hovered = superCategories[safeIndex];
    const activeSubs = hovered ? (activeSubMap[hovered.name.trim()] || new Set()) : new Set();
    const subs = (hovered?.sub_categories || []).filter(sub => activeSubs.has(sub.name.trim()));

    return (
        <div className="relative" dir="rtl" style={{ position: 'static' }}>
            <button
                ref={triggerRef}
                onClick={() => setIsOpen(v => !v)}
                aria-expanded={isOpen}
                className={triggerClassName ? `group ${triggerClassName}` : `group inline-flex h-10 items-center gap-2 rounded-lg px-3 py-2 text-base font-medium transition-all duration-200 ${
                    isOpen
                        ? 'bg-teal-50 text-teal-700'
                        : 'text-slate-600 hover:text-teal-600 hover:bg-teal-50'
                }`}
            >
                {showIcon && <LayoutGrid className="w-4 h-4" />}
                {label}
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
                        className="fixed mt-3 z-[999] w-[900px] max-w-[95vw] rounded-2xl overflow-hidden shadow-2xl border border-slate-100"
                        style={{
                            top: triggerRef.current ? triggerRef.current.getBoundingClientRect().bottom + 12 : 80,
                            left: 'calc(50vw - 450px)',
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
                                    <p className="text-slate-400 text-xs">{superCategories.length} קטגוריות על פעילות</p>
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

                        {/* Body: ימין = קטגוריות על (כרטיסיות גדולות), שמאל = תתי קטגוריות */}
                        <div className="flex bg-white" style={{ minHeight: 380 }}>
                            {/* רשימת קטגוריות על — כרטיסיות גדולות ומרשימות */}
                            <div className="w-[340px] flex-shrink-0 bg-slate-50 border-l border-slate-100 p-3 overflow-y-auto" style={{ maxHeight: 420 }}>
                                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold px-2 mb-2">קטגוריות על</p>
                                <div className="grid grid-cols-2 gap-2">
                                    {superCategories.map((sc, idx) => {
                                        const Icon = getIconByKey(sc.icon);
                                        const isActive = hoveredIndex === idx;
                                        const subCount = (activeSubMap[sc.name.trim()] || new Set()).size;
                                        return (
                                            <button
                                                key={sc.id}
                                                onMouseEnter={() => setHoveredIndex(idx)}
                                                onClick={() => handleSuperClick(sc)}
                                                className={`flex flex-col items-center gap-2 p-4 rounded-xl text-center transition-all duration-200 ${
                                                    isActive
                                                        ? 'bg-teal-600 text-white shadow-lg scale-105'
                                                        : 'bg-white text-slate-600 hover:bg-teal-50 hover:text-teal-700 hover:shadow-md border border-slate-100'
                                                }`}
                                            >
                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${
                                                    isActive ? 'bg-white/20' : 'bg-teal-50 text-teal-600'
                                                }`}>
                                                    <Icon className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <span className="text-sm font-bold block leading-tight">{sc.name}</span>
                                                    {subCount > 0 && (
                                                        <span className={`text-[10px] mt-0.5 block ${isActive ? 'text-white/70' : 'text-slate-400'}`}>
                                                            {subCount} תת-קטגוריות
                                                        </span>
                                                    )}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* תתי קטגוריות של קטגוריית העל הנבחרת */}
                            <div className="flex-1 p-5 overflow-y-auto" style={{ maxHeight: 420 }}>
                                {hovered ? (
                                    <>
                                        <div className="flex items-center justify-between mb-3">
                                            <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">
                                                תחת: <span className="text-teal-600 normal-case">{hovered.name}</span>
                                            </p>
                                            <button
                                                onClick={() => handleSuperClick(hovered)}
                                                className="text-xs text-teal-600 hover:text-teal-800 font-semibold flex items-center gap-1 hover:underline"
                                            >
                                                <ArrowLeft className="w-3 h-3" />
                                                הצג את כל העסקים
                                            </button>
                                        </div>
                                        {subs.length > 0 ? (
                                            <div className="grid grid-cols-2 gap-2">
                                                {subs.map((sub, i) => {
                                                    const SubIcon = getIconByKey(hovered.icon);
                                                    return (
                                                        <button
                                                            key={i}
                                                            onClick={() => handleSubClick(hovered, sub.name)}
                                                            className="group flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-teal-50 transition-all duration-150 text-right w-full border border-transparent hover:border-teal-100"
                                                        >
                                                            <div className="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-100 text-slate-400 group-hover:bg-teal-100 group-hover:text-teal-600 transition-all flex-shrink-0">
                                                                <SubIcon className="w-4 h-4" />
                                                            </div>
                                                            <span className="text-sm text-slate-700 group-hover:text-teal-700 font-medium transition-colors">
                                                                {sub.name}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="text-center py-8">
                                                <p className="text-sm text-slate-400 mb-3">אין תתי קטגוריות מוגדרות</p>
                                                <button
                                                    onClick={() => handleSuperClick(hovered)}
                                                    className="text-xs text-teal-600 hover:text-teal-800 font-semibold inline-flex items-center gap-1 hover:underline"
                                                >
                                                    <ArrowLeft className="w-3 h-3" />
                                                    הצג את כל העסקים ב"{hovered.name}"
                                                </button>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <p className="text-xs text-slate-400 mt-8 text-center">רחף על קטגוריית על לצפייה בתתי הקטגוריות</p>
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