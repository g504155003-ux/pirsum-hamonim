/**
 * BusinessIndexMenu — תפריט "אינדקס עסקים" בניווט
 * עסק → קטגוריה → עיר → דף SEO
 */
import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { BookOpen, ChevronLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function makeSlugPart(text) {
    if (!text) return '';
    return text.trim().replace(/\s+/g, '-');
}

export default function BusinessIndexMenu() {
    const [businesses, setBusinesses] = useState([]);
    const [validBusinesses, setValidBusinesses] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [hoveredBiz, setHoveredBiz] = useState(null);
    const [hoveredCat, setHoveredCat] = useState(null);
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
        const fetch = async () => {
            try {
                const all = await base44.entities.Business.filter(
                    { is_active: true }, 'name', 500
                );
                setBusinesses(all);
                // רק עסקים עם קטגוריות + ערים לתצוגת התפריט
                const valid = all.filter(b =>
                    (b.categories || []).length > 0 &&
                    ((b.locations || []).length > 0 || (b.addresses || []).some(a => a.city))
                );
                setValidBusinesses(valid);
                if (valid.length > 0) {
                    setHoveredBiz(valid[0].id);
                    const firstBiz = valid[0];
                    const cats = firstBiz.categories || [];
                    if (cats.length > 0) setHoveredCat(cats[0]);
                }
            } catch (e) {
                console.error(e);
            }
        };
        fetch();
    }, []);

    const activeBiz = validBusinesses.find(b => b.id === hoveredBiz);
    const activeCats = activeBiz ? (activeBiz.categories || []) : [];
    const activeCities = activeBiz
        ? [
            ...(activeBiz.locations || []),
            ...(activeBiz.addresses || []).map(a => a.city).filter(Boolean)
          ].filter((v, i, arr) => arr.indexOf(v) === i)
        : [];

    return (
        <div className="relative" dir="rtl">
            <button
                ref={triggerRef}
                onClick={() => setIsOpen(v => !v)}
                className={`group inline-flex h-10 items-center gap-2 rounded-lg px-3 py-2 text-base font-medium transition-all duration-200 ${
                    isOpen
                        ? 'bg-teal-50 text-teal-700'
                        : 'text-slate-600 hover:text-teal-600 hover:bg-teal-50'
                }`}
            >
                <BookOpen className="w-4 h-4" />
                אינדקס עסקים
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
                        className="fixed mt-3 z-[999] rounded-2xl overflow-hidden shadow-2xl border border-slate-100"
                        style={{
                            top: triggerRef.current ? triggerRef.current.getBoundingClientRect().bottom + 12 : 80,
                            right: triggerRef.current ? window.innerWidth - triggerRef.current.getBoundingClientRect().right : 'auto',
                            width: 680,
                            boxShadow: '0 25px 60px -12px rgba(0,0,0,0.18)'
                        }}
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-l from-slate-900 to-slate-800 px-6 py-4">
                            <div className="flex items-center gap-3">
                                <div className="bg-teal-500/20 p-2 rounded-lg">
                                    <BookOpen className="w-4 h-4 text-teal-400" />
                                </div>
                                <div>
                                    <p className="text-white font-bold text-sm">אינדקס עסקים</p>
                                    <p className="text-slate-400 text-xs">{businesses.length} עסקים פעילים</p>
                                </div>
                            </div>
                        </div>

                        {/* Body - 3 columns */}
                        <div className="flex bg-white" style={{ minHeight: 320, maxHeight: 400 }}>
                            {/* Column 1: Businesses */}
                            <div className="w-48 flex-shrink-0 border-l border-slate-100 overflow-y-auto">
                                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold px-3 py-2 sticky top-0 bg-white border-b border-slate-50">עסקים</p>
                                {validBusinesses.map(biz => (
                                    <button
                                        key={biz.id}
                                        onMouseEnter={() => {
                                            setHoveredBiz(biz.id);
                                            setHoveredCat((biz.categories || [])[0] || null);
                                        }}
                                        className={`w-full text-right px-3 py-2 text-xs font-medium transition-all flex items-center justify-between gap-1 ${
                                            hoveredBiz === biz.id
                                                ? 'bg-teal-600 text-white'
                                                : 'text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        <span className="truncate">{biz.name}</span>
                                        <ChevronLeft className="w-3 h-3 flex-shrink-0 opacity-50" />
                                    </button>
                                ))}
                            </div>

                            {/* Column 2: Categories */}
                            <div className="w-48 flex-shrink-0 border-l border-slate-100 overflow-y-auto">
                                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold px-3 py-2 sticky top-0 bg-white border-b border-slate-50">קטגוריות</p>
                                {activeCats.length === 0 && (
                                    <p className="text-xs text-slate-400 px-3 py-4">בחר עסק</p>
                                )}
                                {activeCats.map(cat => (
                                    <button
                                        key={cat}
                                        onMouseEnter={() => setHoveredCat(cat)}
                                        className={`w-full text-right px-3 py-2 text-xs font-medium transition-all flex items-center justify-between gap-1 ${
                                            hoveredCat === cat
                                                ? 'bg-teal-600 text-white'
                                                : 'text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        <span className="truncate">{cat}</span>
                                        <ChevronLeft className="w-3 h-3 flex-shrink-0 opacity-50" />
                                    </button>
                                ))}
                            </div>

                            {/* Column 3: Cities (links) */}
                            <div className="flex-1 overflow-y-auto">
                                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold px-3 py-2 sticky top-0 bg-white border-b border-slate-50">ערים</p>
                                {(!hoveredBiz || !hoveredCat) && (
                                    <p className="text-xs text-slate-400 px-3 py-4">בחר קטגוריה</p>
                                )}
                                {hoveredBiz && hoveredCat && activeCities.map(city => {
                                    const bizSlug = makeSlugPart(activeBiz?.name || '');
                                    const catSlug = makeSlugPart(hoveredCat);
                                    const citySlug = makeSlugPart(city);
                                    // לא encodeURIComponent — React Router מטפל בזה נכון
                                    const url = `/${bizSlug}/${catSlug}/${citySlug}`;
                                    return (
                                        <Link
                                            key={city}
                                            to={url}
                                            onClick={() => setIsOpen(false)}
                                            className="block text-right px-3 py-2 text-xs font-medium text-slate-600 hover:bg-teal-50 hover:text-teal-700 transition-all"
                                        >
                                            {city}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}