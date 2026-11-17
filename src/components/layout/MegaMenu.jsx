import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { getIconByKey } from '@/lib/iconMap';
import { categoryIconFor } from '@/lib/categoryIcons';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Map, Bot, LayoutGrid, ChevronLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { isBusinessSubscriptionActive } from '@/lib/businessSubscriptionUtils';
import { Smile } from '@/components/ds';
import { cn } from '@/lib/utils';

const toSlug = (name) => name.trim().replace(/\s+/g, '-');

// Category icon: the animated brand icon when there is one, otherwise the category's own icon in a soft tile
function CatIcon({ sc, className }) {
    const svg = categoryIconFor(sc.name);
    if (svg) return <img src={`/ds/categories/${svg}.svg`} alt="" className={cn('h-11 w-11 shrink-0', className)} />;
    const Icon = getIconByKey(sc.icon);
    return (
        <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--ds-surface-blue)] text-[var(--ds-blue)]', className)}>
            <Icon className="h-5 w-5" />
        </span>
    );
}

// "עסקים ובעלי מקצוע": a full-width panel under the site header — categories on the right,
// the hovered category's sub-categories in the middle, quick ways in on the left.
export default function MegaMenu({ label = 'קטגוריות', triggerClassName, showIcon = true }) {
    const [isOpen, setIsOpen] = useState(false);
    const [hoveredIndex, setHoveredIndex] = useState(0);
    const [top, setTop] = useState(0);
    const menuRef = useRef(null);
    const triggerRef = useRef(null);
    const navigate = useNavigate();
    const location = useLocation();

    // close on outside click, Escape and route change
    useEffect(() => {
        const onDown = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target) && triggerRef.current && !triggerRef.current.contains(e.target)) setIsOpen(false);
        };
        const onKey = (e) => { if (e.key === 'Escape') setIsOpen(false); };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
    }, []);
    useEffect(() => { setIsOpen(false); }, [location.pathname]);

    // the panel opens right under the whole sticky header, edge to edge
    useLayoutEffect(() => {
        if (!isOpen) return undefined;
        const place = () => {
            const header = triggerRef.current?.closest('header');
            setTop(Math.round((header || triggerRef.current)?.getBoundingClientRect().bottom || 80));
        };
        place();
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, { passive: true });
        return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place); };
    }, [isOpen]);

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

    // only categories (and sub-categories) that have at least one active business
    const activeSuperNames = new Set();
    const activeSubMap = {};
    const countBySuper = {};
    activeBusinesses.filter(isBusinessSubscriptionActive).forEach((b) => {
        const main = b.main_category?.trim();
        if (!main) return;
        activeSuperNames.add(main);
        countBySuper[main] = (countBySuper[main] || 0) + 1;
        const sub = b.sub_category?.trim();
        if (sub) {
            if (!activeSubMap[main]) activeSubMap[main] = new Set();
            activeSubMap[main].add(sub);
        }
    });

    const superCategories = (superCategoriesRaw || []).filter((sc) => activeSuperNames.has(sc.name.trim()));

    const goSuper = (sc) => { setIsOpen(false); navigate(`/category/${toSlug(sc.name)}`); };
    const goSub = (sc, subName) => { setIsOpen(false); navigate(`/category/${toSlug(sc.name)}/${encodeURIComponent(toSlug(subName))}`); };

    const safeIndex = Math.max(0, Math.min(hoveredIndex, Math.max(0, superCategories.length - 1)));
    const hovered = superCategories[safeIndex];
    const activeSubs = hovered ? (activeSubMap[hovered.name.trim()] || new Set()) : new Set();
    const subs = (hovered?.sub_categories || []).filter((sub) => activeSubs.has(sub.name.trim()));

    return (
        <div dir="rtl" style={{ position: 'static' }}>
            <button
                ref={triggerRef}
                onClick={() => setIsOpen((v) => !v)}
                aria-expanded={isOpen}
                className={triggerClassName ? `group ${triggerClassName}` : 'group inline-flex h-10 items-center gap-2 rounded-lg px-3 py-2 text-base font-medium'}
            >
                {showIcon && <LayoutGrid className="h-4 w-4" />}
                {label}
                <motion.div animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.2 }} className="h-3.5 w-3.5 opacity-50">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 9l6 6 6-6" /></svg>
                </motion.div>
            </button>

            <AnimatePresence>
                {isOpen && (
                    <>
                        {/* dim the page under the panel */}
                        <motion.div
                            key="backdrop"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="fixed inset-x-0 bottom-0 z-[998] bg-[rgba(17,69,122,0.18)] backdrop-blur-[2px]"
                            style={{ top }}
                            onClick={() => setIsOpen(false)}
                            aria-hidden
                        />
                        <motion.div
                            key="panel"
                            ref={menuRef}
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.2, ease: 'easeOut' }}
                            className="ds-root fixed inset-x-0 z-[999] border-t border-[var(--ds-border-soft)] bg-white shadow-[0_24px_48px_-18px_rgba(17,69,122,0.35)]"
                            style={{ top }}
                        >
                            <div className="mx-auto grid max-h-[calc(100vh-160px)] w-full max-w-[1488px] gap-8 px-4 py-8 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)_300px] lg:px-6">
                                {/* categories */}
                                <div className="min-h-0 overflow-y-auto">
                                    <p className="mb-3 text-[13px] font-semibold text-[var(--ds-ink-muted)]">תחומים · {superCategories.length}</p>
                                    <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                                        {superCategories.map((sc, idx) => {
                                            const active = idx === safeIndex;
                                            return (
                                                <li key={sc.id}>
                                                    <button
                                                        type="button"
                                                        onMouseEnter={() => setHoveredIndex(idx)}
                                                        onFocus={() => setHoveredIndex(idx)}
                                                        onClick={() => goSuper(sc)}
                                                        className={cn(
                                                            'flex w-full items-center gap-3 rounded-[14px] px-2.5 py-2 text-start transition-colors',
                                                            active ? 'bg-[#fef3cd]' : 'hover:bg-[var(--ds-surface-blue)]'
                                                        )}
                                                    >
                                                        <CatIcon sc={sc} />
                                                        <span className="min-w-0 flex-1">
                                                            <span className="block truncate text-[15px] font-bold text-[var(--ds-blue)]">{sc.name}</span>
                                                            <span className="block text-[12px] text-[var(--ds-ink-muted)]">{countBySuper[sc.name.trim()] || 0} עסקים</span>
                                                        </span>
                                                        {active && <ChevronLeft className="h-4 w-4 shrink-0 text-[var(--ds-blue)]" />}
                                                    </button>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>

                                {/* sub-categories of the hovered category */}
                                <div className="min-h-0 overflow-y-auto border-[var(--ds-border-soft)] lg:border-x lg:px-8">
                                    {hovered && (
                                        <AnimatePresence mode="wait">
                                            <motion.div key={hovered.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                                                <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                                                    <div className="flex items-center gap-3">
                                                        <CatIcon sc={hovered} className="h-14 w-14" />
                                                        <h3 className="text-[26px] font-black leading-tight text-[var(--ds-blue)]">{hovered.name}</h3>
                                                    </div>
                                                    <button type="button" onClick={() => goSuper(hovered)} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--ds-blue)] hover:underline">
                                                        לכל העסקים בתחום <ArrowLeft className="h-4 w-4" />
                                                    </button>
                                                </div>
                                                {subs.length > 0 ? (
                                                    <div className="flex flex-wrap gap-2">
                                                        {subs.map((sub) => (
                                                            <button
                                                                key={sub.name}
                                                                type="button"
                                                                onClick={() => goSub(hovered, sub.name)}
                                                                className="rounded-full border border-[var(--ds-border-soft)] bg-white px-4 py-2 text-[14px] text-[var(--ds-blue)] transition-colors hover:border-[var(--ds-blue)] hover:bg-[var(--ds-surface-blue)]"
                                                            >
                                                                {sub.name}
                                                            </button>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <p className="text-[14px] text-[var(--ds-ink-muted)]">כל העסקים בתחום מוצגים בעמוד התחום.</p>
                                                )}
                                            </motion.div>
                                        </AnimatePresence>
                                    )}
                                </div>

                                {/* quick ways in */}
                                <div className="flex flex-col gap-3">
                                    <Link
                                        to={createPageUrl('AgentSearch')}
                                        onClick={() => setIsOpen(false)}
                                        className="group relative overflow-hidden rounded-[20px] bg-[var(--ds-blue)] p-5 text-white"
                                    >
                                        <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--ds-yellow)] text-[var(--ds-blue)]"><Bot className="h-5 w-5" /></span>
                                        <b className="block text-[18px] font-black">לא בטוחים מה מחפשים?</b>
                                        <span className="mt-1 block text-[13px] text-white/75">תארו את הצורך והבוט ימצא את העסק המתאים</span>
                                        <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-bold text-[var(--ds-yellow)]">לחיפוש חכם <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" /></span>
                                        <Smile className="pointer-events-none absolute -bottom-3 -left-6 w-[130px] opacity-15" color="#fff" />
                                    </Link>
                                    <Link
                                        to={createPageUrl('BusinessMap')}
                                        onClick={() => setIsOpen(false)}
                                        className="flex items-center gap-3 rounded-[16px] bg-[var(--ds-surface-blue)] px-4 py-3 text-[15px] font-bold text-[var(--ds-blue)] transition-colors hover:bg-[#dfe8f3]"
                                    >
                                        <Map className="h-5 w-5" /> עסקים במפה
                                    </Link>
                                    <Link
                                        to={createPageUrl('Search')}
                                        onClick={() => setIsOpen(false)}
                                        className="flex items-center justify-between rounded-[16px] bg-[#fef3cd] px-4 py-3 text-[15px] font-bold text-[var(--ds-blue)] transition-colors hover:bg-[#fdebb0]"
                                    >
                                        לכל העסקים <ArrowLeft className="h-4 w-4" />
                                    </Link>
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
}
