import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { ChevronLeft, Building2, Plus } from 'lucide-react';
import { CITY_NEIGHBORHOODS, MAIN_CITIES, getExpandedLocations } from '@/lib/businessLocationUtils';

export default function CategoryCityLinks() {
    const [pages, setPages] = useState([]);
    const [businesses, setBusinesses] = useState([]);
    const [allCities, setAllCities] = useState([]);
    const [allCategories, setAllCategories] = useState([]);
    const [activeCategory, setActiveCategory] = useState(null);
    const [activeCity, setActiveCity] = useState(null);
    const [activeNeighborhood, setActiveNeighborhood] = useState(null);
    const [isOpen, setIsOpen] = useState(false);

    const menuRef = useRef(null);

    const [menuConfig, setMenuConfig] = useState([]);

    useEffect(() => {
        Promise.all([
            base44.entities.CategoryCityPage.list(undefined, 500),
            base44.entities.Business.filter({ is_active: true }, undefined, 1000),
            base44.entities.City.list(undefined, 500),
            base44.entities.Category.list(undefined, 500),
            base44.entities.MenuConfig.filter({ is_active: true }, undefined, 500),
        ]).then(([pagesData, bizData, citiesData, catsData, configData]) => {
            setPages(pagesData || []);
            setBusinesses(bizData || []);
            setAllCities(citiesData || []);
            setAllCategories(catsData || []);
            setMenuConfig(configData || []);
        }).catch(console.error);
    }, []);

    // Close on outside click
    useEffect(() => {
        const handler = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setIsOpen(false);
                setActiveCategory(null);
                setActiveCity(null);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const pagesBySlug = useMemo(() => {
        const map = {};
        pages.forEach(p => { map[p.slug] = p; });
        return map;
    }, [pages]);

    // Group businesses by category -> city (with city<->neighborhood expansion)
    const grouped = useMemo(() => {
        const map = {}; // category -> city -> businesses[]
        businesses.forEach(b => {
            const cats = b.categories?.length ? b.categories : (b.main_category ? [b.main_category] : []);
            const expanded = getExpandedLocations(b);
            cats.forEach(cat => {
                if (!map[cat]) map[cat] = {};
                expanded.forEach(city => {
                    if (!map[cat][city]) map[cat][city] = [];
                    map[cat][city].push(b);
                });
            });
        });
        return map;
    }, [businesses]);

    // All categories from Category entity + businesses + MenuConfig
    const sortedCategories = useMemo(() => {
        const fromCats = allCategories.map(c => c.name);
        const fromBiz = Object.keys(grouped);
        const fromConfig = menuConfig.filter(i => i.type === 'category').map(i => i.name);
        const all = [...new Set([...fromCats, ...fromBiz, ...fromConfig])].filter(Boolean);
        return all.sort((a, b) => a.localeCompare(b, 'he'));
    }, [grouped, allCategories, menuConfig]);

    const getSlug = (category, city) =>
        `${category}-${city}`.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');

    const getCategoryPageUrl = (category, city) => {
        const slug = getSlug(category, city);
        if (pagesBySlug[slug]) return `${createPageUrl("CategoryCity")}?slug=${encodeURIComponent(slug)}`;
        return `${createPageUrl("CategoryCity")}?category=${encodeURIComponent(category)}&city=${encodeURIComponent(city)}`;
    };

    // Only main cities for column 2 — hard-coded + from MenuConfig + from active businesses
    const citiesForCategory = useMemo(() => {
        if (!activeCategory) return [];
        const configCities = menuConfig.filter(i => i.type === 'city').map(i => i.name);
        // Collect cities directly from businesses in this category
        const bizCities = [];
        businesses.forEach(b => {
            const cats = b.categories?.length ? b.categories : (b.main_category ? [b.main_category] : []);
            if (!cats.includes(activeCategory)) return;
            (b.locations || []).forEach(l => { if (l?.trim()) bizCities.push(l.trim()); });
            (b.addresses || []).forEach(a => { if (a.city?.trim()) bizCities.push(a.city.trim()); });
        });
        const allCitiesList = [...new Set([...MAIN_CITIES, ...configCities, ...bizCities])];
        return allCitiesList.filter(c => c !== 'ארצי').concat(['ארצי']).sort((a, b) => {
            if (a === 'ארצי') return 1;
            if (b === 'ארצי') return -1;
            return a.localeCompare(b, 'he');
        });
    }, [activeCategory, menuConfig, businesses]);

    // Neighborhoods for active city in column 3 — hard-coded + from MenuConfig
    const neighborhoodsForCity = useMemo(() => {
        if (!activeCity) return [];
        const hardCoded = CITY_NEIGHBORHOODS[activeCity] || [];
        const fromConfig = menuConfig.filter(i => i.type === 'neighborhood' && i.parent_city === activeCity).map(i => i.name);
        return [...new Set([...hardCoded, ...fromConfig])];
    }, [activeCity, menuConfig]);

    // Businesses for city
    const businessesForCityAndCategory = useMemo(() => {
        if (!activeCategory || !activeCity) return [];
        return grouped[activeCategory]?.[activeCity] || [];
    }, [activeCategory, activeCity, grouped]);

    // Businesses for neighborhood
    const businessesForNeighborhood = useMemo(() => {
        if (!activeCategory || !activeNeighborhood) return [];
        return grouped[activeCategory]?.[activeNeighborhood] || [];
    }, [activeCategory, activeNeighborhood, grouped]);

    if (sortedCategories.length === 0 && allCities.length === 0) return null;

    return (
        <div className="flex justify-center py-6 bg-white border-t border-slate-100" dir="rtl" ref={menuRef}>
            {/* Trigger Button */}
            <div className="relative">
                <button
                    onMouseEnter={() => setIsOpen(true)}
                    onClick={() => setIsOpen(v => !v)}
                    className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-full text-sm font-medium transition-colors shadow-sm"
                >
                    <Building2 className="w-4 h-4" />
                    כל העסקים והצטרפות לפרסום
                    <ChevronLeft className={`w-4 h-4 transition-transform ${isOpen ? '-rotate-90' : ''}`} />
                </button>

                {isOpen && (
                    <div
                        className="absolute top-full mt-2 right-0 flex shadow-2xl rounded-2xl border border-slate-100 bg-white overflow-hidden z-50"
                        style={{ minWidth: '180px' }}
                        onMouseLeave={() => { setIsOpen(false); setActiveCategory(null); setActiveCity(null); setActiveNeighborhood(null); }}
                    >
                        {/* Column 1: Categories */}
                        <div className="w-48 border-l border-slate-100 overflow-y-auto max-h-80 py-2">
                            {sortedCategories.map(cat => (
                                <div
                                    key={cat}
                                    onMouseEnter={() => { setActiveCategory(cat); setActiveCity(null); }}
                                    className={`flex items-center justify-between px-4 py-2 cursor-pointer text-sm transition-colors ${activeCategory === cat ? 'bg-teal-50 text-teal-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
                                >
                                    <span>{cat}</span>
                                    <ChevronLeft className="w-3 h-3 opacity-40" />
                                </div>
                            ))}
                        </div>

                        {/* Column 2: Cities */}
                        {activeCategory && (
                            <div className="w-40 border-l border-slate-100 overflow-y-auto max-h-80 py-2">
                                {citiesForCategory.map(city => (
                                    <div
                                        key={city}
                                        onMouseEnter={() => { setActiveCity(city); setActiveNeighborhood(null); }}
                                        className={`flex items-center justify-between px-4 py-2 cursor-pointer text-sm transition-colors ${activeCity === city ? 'bg-teal-50 text-teal-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
                                    >
                                        <span>{city}</span>
                                        <ChevronLeft className="w-3 h-3 opacity-40" />
                                    </div>
                                ))}
                                {/* Join CTA per category */}
                                <Link
                                    to={`${createPageUrl("JoinUs")}?category=${encodeURIComponent(activeCategory)}`}
                                    className="flex items-center gap-1 px-4 py-2 text-xs text-amber-600 hover:bg-amber-50 transition-colors border-t border-slate-100 mt-1"
                                >
                                    <Plus className="w-3 h-3" />
                                    פרסם עסק כאן
                                </Link>
                            </div>
                        )}

                        {/* Column 3: Neighborhoods + Businesses + Join */}
                        {activeCategory && activeCity && (
                            <div className="w-52 overflow-y-auto max-h-80 py-2">
                                <Link
                                    to={getCategoryPageUrl(activeCategory, activeCity)}
                                    className="block px-4 py-2 text-xs font-bold text-teal-700 hover:bg-teal-50 transition-colors"
                                >
                                    {activeCategory} ב{activeCity} ←
                                </Link>

                                {/* Neighborhoods */}
                                {neighborhoodsForCity.length > 0 && (
                                    <div className="border-t border-slate-100 mt-1">
                                        <p className="px-4 py-1 text-xs text-slate-400 font-medium">שכונות</p>
                                        {neighborhoodsForCity.map(hood => (
                                            <div
                                                key={hood}
                                                onMouseEnter={() => setActiveNeighborhood(hood)}
                                                className={`flex items-center justify-between px-4 py-1.5 cursor-pointer text-sm transition-colors ${activeNeighborhood === hood ? 'bg-teal-50 text-teal-700 font-semibold' : 'text-slate-600 hover:bg-teal-50 hover:text-teal-700'}`}
                                            >
                                                <span className="truncate">{hood}</span>
                                                <ChevronLeft className="w-3 h-3 opacity-40 flex-shrink-0 mr-1" />
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Businesses in city */}
                                {businessesForCityAndCategory.length > 0 && (
                                    <div className="border-t border-slate-100 mt-1">
                                        <p className="px-4 py-1 text-xs text-slate-400 font-medium">עסקים</p>
                                        {businessesForCityAndCategory.map(b => (
                                            <Link
                                                key={b.id}
                                                to={`${createPageUrl("Business")}?id=${b.id}`}
                                                className="block px-4 py-1.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors truncate"
                                            >
                                                {b.name}
                                            </Link>
                                        ))}
                                    </div>
                                )}

                                <Link
                                    to={`${createPageUrl("JoinUs")}?category=${encodeURIComponent(activeCategory)}&city=${encodeURIComponent(activeCity)}`}
                                    className="flex items-center gap-1 px-4 py-2 text-xs text-amber-600 hover:bg-amber-50 transition-colors border-t border-slate-100 mt-1"
                                >
                                    <Plus className="w-3 h-3" />
                                    הצטרף לפרסם ב{activeCity}
                                </Link>
                            </div>
                        )}

                        {/* Column 4: Neighborhood businesses + Join */}
                        {activeCategory && activeCity && activeNeighborhood && (
                            <div className="w-52 border-r border-slate-100 overflow-y-auto max-h-80 py-2">
                                <Link
                                    to={getCategoryPageUrl(activeCategory, activeNeighborhood)}
                                    className="block px-4 py-2 text-xs font-bold text-teal-700 hover:bg-teal-50 transition-colors"
                                >
                                    {activeCategory} ב{activeCity} / {activeNeighborhood} ←
                                </Link>

                                {businessesForNeighborhood.length > 0 ? (
                                    <div className="border-t border-slate-100 mt-1">
                                        <p className="px-4 py-1 text-xs text-slate-400 font-medium">עסקים בשכונה</p>
                                        {businessesForNeighborhood.map(b => (
                                            <Link
                                                key={b.id}
                                                to={`${createPageUrl("Business")}?id=${b.id}`}
                                                className="block px-4 py-1.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors truncate"
                                            >
                                                {b.name}
                                            </Link>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="px-4 py-2 text-xs text-slate-400 border-t border-slate-100 mt-1">אין עסקים עדיין בשכונה זו</p>
                                )}

                                <div className="border-t border-slate-100 mt-1">
                                    <Link
                                        to={`${createPageUrl("JoinUs")}?category=${encodeURIComponent(activeCategory)}&city=${encodeURIComponent(activeNeighborhood)}`}
                                        className="flex items-center gap-1 px-4 py-2 text-xs text-amber-600 hover:bg-amber-50 transition-colors"
                                    >
                                        <Plus className="w-3 h-3" />
                                        הצטרף לפרסם ב{activeNeighborhood}
                                    </Link>
                                    <Link
                                        to={`${createPageUrl("JoinUs")}?category=${encodeURIComponent(activeCategory)}&city=${encodeURIComponent(activeCity)}`}
                                        className="flex items-center gap-1 px-4 py-2 text-xs text-slate-500 hover:bg-slate-50 transition-colors"
                                    >
                                        <Plus className="w-3 h-3" />
                                        הצטרף לפרסם ב{activeCity}
                                    </Link>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}