import React, { useState, useEffect, useRef } from 'react';
import { 
  X,
  Navigation,
  ArrowUpDown,
  Loader2,
  LayoutGrid,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { AnimatePresence, motion } from 'framer-motion';
import HomeSearchBar from '@/components/home/HomeSearchBar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import MultiSelectFilter from "@/components/MultiSelectFilter";
import NewsletterSignupModal from "@/components/home/NewsletterSignupModal";

export default function CategoryTabs({ 
    mainCategoryMap,
    superCategoryIcons,
    cities,
    selectedCategories, 
    selectedCities,
    sortBy,
    showNewThisWeek,
    onToggleNewThisWeek,
    hasNewBusinesses,
    showWithWebsite,
    onToggleWithWebsite,
    showOnSale,
    onToggleOnSale,
    hasBusinessesOnSale,
    onSelectCategory,
    onSelectCity,
    onSortChange,
    onSortByDistance,
    distanceLoading,
    categorySidebarOpen,
    onToggleCategorySidebar
}) {
    const [showSaleBanner, setShowSaleBanner] = useState(false);
    const [showNewsletterModal, setShowNewsletterModal] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const lastScrollY = useRef(0);

    // מובייל בלבד: בתחילת הגלילה הריבוע נשאר פתוח; כיווץ אוטומטי חד-פעמי רק לאחר כ-500 פיקסלים של גלילה למטה.
    // לאחר פתיחה ידנית של הריבוע, רק לחיצה חוזרת על כפתור הסגירה תסגור אותו (עד חזרה לראש העמוד).
    const autoCollapsedRef = useRef(false);

    useEffect(() => {
        const onScroll = () => {
            const y = window.scrollY;
            if (y < 10) {
                setIsCollapsed(false);
                autoCollapsedRef.current = false;
            } else if (!autoCollapsedRef.current && y > 800 && y - lastScrollY.current > 6) {
                setIsCollapsed(true);
                autoCollapsedRef.current = true;
            }
            lastScrollY.current = y;
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const hasActiveFilters = selectedCategories?.length > 0 || selectedCities?.length > 0 || showNewThisWeek || showWithWebsite || showOnSale;

    const clearFilters = () => {
        if (showNewThisWeek && onToggleNewThisWeek) onToggleNewThisWeek();
        if (showWithWebsite && onToggleWithWebsite) onToggleWithWebsite();
        if (showOnSale && onToggleOnSale) onToggleOnSale();
        onSelectCategory([]);
        onSelectCity([]);
    };

    return (
        <div id="tour-categories-bar" className="sticky top-16 md:top-28 lg:top-20 z-30 bg-white/95 backdrop-blur-xl border-b border-slate-200/60 shadow-sm transition-all duration-300 supports-[backdrop-filter]:bg-white/80">
            {/* קצה תחתון עם כפתור פתיחה — מובייל בלבד */}
            <button
                type="button"
                onClick={() => setIsCollapsed(false)}
                className={`md:hidden w-full items-center justify-center gap-1.5 py-2.5 text-slate-500 font-bold text-sm active:scale-[0.98] transition-transform ${isCollapsed ? 'flex' : 'hidden'}`}
            >
                <ChevronDown className="w-5 h-5 text-teal-600" />
                סינון ומיון
            </button>
            <div className={`container mx-auto px-3 md:px-4 py-3 md:py-4 ${isCollapsed ? 'hidden md:block' : ''}`}>
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-4">
                    
                    {/* Search Bar */}
                    <HomeSearchBar />

                    {/* Filters Group */}
                    <div className="flex flex-1 flex-wrap md:flex-nowrap md:overflow-x-auto justify-center md:justify-start gap-1 md:gap-3 py-1.5 md:py-3 lg:py-0 px-0 scrollbar-hide items-center min-w-0">


                        {/* Category Filter - toggle sticky sidebar */}
                        <Button
                            variant={categorySidebarOpen ? "default" : "outline"}
                            onClick={onToggleCategorySidebar}
                            className={`rounded-full h-8 md:h-11 px-3 md:px-6 text-xs md:text-sm font-bold shadow-sm transition-all whitespace-nowrap flex items-center gap-2 shrink-0 ${
                                categorySidebarOpen
                                    ? 'bg-teal-600 hover:bg-teal-700 text-white border-teal-600'
                                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-teal-600 hover:border-teal-200'
                            }`}
                        >
                            <LayoutGrid className="w-4 h-4" />
                            כל הקטגוריות
                            <ChevronDown className={`w-4 h-4 transition-transform ${categorySidebarOpen ? 'rotate-180' : ''}`} />
                        </Button>

                        {/* City MultiSelect */}
                        <div className="w-[130px] md:w-[180px] shrink-0">
                            <MultiSelectFilter
                                options={cities}
                                selectedValues={selectedCities}
                                onChange={onSelectCity}
                                placeholder="כל הארץ"
                                searchPlaceholder="חפש עיר..."
                                emptyMessage="לא נמצאו ערים"
                                className="rounded-full h-8 md:h-11"
                            />
                        </div>

                        {/* Sort Select */}
                        <Select 
                            value={sortBy || "recommended"} 
                            onValueChange={onSortChange}
                        >
                            <SelectTrigger className="w-[110px] md:w-[150px] h-8 md:h-11 rounded-full border-slate-200 bg-white hover:bg-slate-50 shadow-sm hover:shadow-md text-right transition-all duration-200 hover:border-teal-200 text-slate-600" dir="rtl">
                                <div className="flex items-center gap-2 truncate w-full">
                                    <ArrowUpDown className="w-4 h-4 text-slate-500 flex-shrink-0" />
                                    <span className="truncate flex-1 text-right block">
                                        {sortBy === 'recommended' && 'כל העסקים'}
                                        {sortBy === 'newest' && 'חדש באתר'}
                                        {sortBy === 'name' && 'לפי שם (א-ב)'}
                                        {sortBy === 'grouped_categories' && 'לפי קטגוריות'}
                                        {sortBy === 'distance' && 'לפי מרחק'}
                                    </span>
                                </div>
                            </SelectTrigger>
                            <SelectContent align="end" dir="rtl" sideOffset={5} position="popper">
                                <SelectItem value="recommended">כל העסקים</SelectItem>
                                <SelectItem value="newest">חדש באתר</SelectItem>
                                <SelectItem value="name">לפי שם (א-ב)</SelectItem>
                                <SelectItem value="grouped_categories">לפי קטגוריות</SelectItem>
                                <SelectItem value="distance">לפי מרחק</SelectItem>
                            </SelectContent>
                        </Select>

                        <Button 
                            variant={sortBy === 'grouped_categories' ? "default" : "outline"}
                            onClick={() => {
                                if (sortBy === 'grouped_categories') {
                                    onSortChange('recommended');
                                } else {
                                    onSelectCategory([]);
                                    onSelectCity([]);
                                    onSortChange('grouped_categories');
                                }
                            }}
                            className={`rounded-full h-8 md:h-11 px-3 md:px-6 text-xs md:text-sm font-bold shadow-sm transition-all ${sortBy === 'grouped_categories' ? 'bg-teal-600 hover:bg-teal-700 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-teal-600 hover:border-teal-200'}`}
                        >
                            לפי קטגוריות
                        </Button>

                        {/* Sort by Distance Button */}
                        <Button
                            variant={sortBy === 'distance' ? "default" : "outline"}
                            onClick={onSortByDistance}
                            disabled={distanceLoading}
                            className={`rounded-full h-8 md:h-11 px-3 md:px-6 text-xs md:text-sm font-extrabold shadow-sm transition-all whitespace-nowrap flex items-center gap-1.5 ${
                                sortBy === 'distance'
                                    ? 'bg-teal-600 hover:bg-teal-700 text-white border-teal-600'
                                    : 'bg-white border-2 border-teal-400 text-teal-700 hover:bg-teal-50 hover:border-teal-500'
                            }`}
                        >
                            {distanceLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                            {distanceLoading ? 'מחשב מרחק...' : 'מיין לפי מרחק'}
                        </Button>

                        {/* On Sale Button */}
                        {hasBusinessesOnSale && (
                            <Button 
                                variant={showOnSale ? "default" : "outline"}
                                onClick={() => {
                                    onToggleOnSale();
                                    if (!showOnSale) setShowSaleBanner(true);
                                    else setShowSaleBanner(false);
                                }}
                                className={`rounded-full h-8 md:h-11 px-3 md:px-6 text-xs md:text-sm font-bold shadow-sm transition-all whitespace-nowrap ${
                                    showOnSale 
                                        ? 'bg-red-500 hover:bg-red-600 text-white border-red-500' 
                                        : 'bg-white border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400'
                                }`}
                            >
                                🔥 עכשיו במבצע
                            </Button>
                        )}

                        {/* New This Week Button */}
                        {hasNewBusinesses && (
                            <Button 
                                variant={showNewThisWeek ? "default" : "outline"}
                                onClick={onToggleNewThisWeek}
                                className={`rounded-full h-8 md:h-11 px-3 md:px-6 text-xs md:text-sm font-bold shadow-sm transition-all ${
                                    showNewThisWeek 
                                        ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-500' 
                                        : 'bg-white border-amber-300 text-amber-700 hover:bg-amber-50 hover:border-amber-400'
                                }`}
                            >
                                {showNewThisWeek ? 'כל העסקים' : 'חדשים מהשבוע'}
                            </Button>
                        )}

                        {/* With Website Button */}
                        <Button 
                            variant={showWithWebsite ? "default" : "outline"}
                            onClick={onToggleWithWebsite}
                            className={`rounded-full h-8 md:h-11 px-3 md:px-6 text-xs md:text-sm font-bold shadow-sm transition-all whitespace-nowrap ${
                                                                showWithWebsite 
                                    ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600' 
                                    : 'bg-white border-blue-200 text-blue-700 hover:bg-blue-50 hover:border-blue-400'
                            }`}
                        >
                            🌐 עם אתר
                        </Button>

                        {/* Clear Filters Button */}
                        {hasActiveFilters && (
                            <Button 
                                variant="ghost" 
                                size="icon"
                                onClick={clearFilters}
                                className="h-10 w-10 rounded-xl text-slate-500 hover:text-red-500 hover:bg-red-50 shrink-0"
                            >
                                <X className="w-4 h-4" />
                            </Button>
                        )}
                    </div>
                </div>
                {/* כפתור סגירה בולט בתחתית הריבוע — מובייל בלבד */}
                <button
                    type="button"
                    onClick={() => setIsCollapsed(true)}
                    className={`md:hidden mt-2 w-full flex items-center justify-center gap-2 py-2.5 rounded-full bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md active:scale-[0.98] transition-all`}
                >
                    <ChevronUp className="w-4 h-4" />
                    סגירת הסינון והמיון
                </button>
            </div>
        {/* Sale Newsletter Banner */}
        <AnimatePresence>
            {showSaleBanner && (
                <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className="border-t border-red-100 bg-gradient-to-l from-red-50 to-orange-50"
                >
                    <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <span className="text-xl">🔔</span>
                            <p className="text-sm font-semibold text-slate-700 leading-snug">
                                <span className="font-black text-red-600">רוצה לקבל מבצעים לפני כולם?</span>
                                {" "}הצטרף לניוזלטר וקבל מבצעים, הנחות ומכירות מיוחדות ישירות למייל או לוואטסאפ שלך.
                            </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <Button
                                size="sm"
                                onClick={() => setShowNewsletterModal(true)}
                                className="bg-red-500 hover:bg-red-600 text-white font-bold rounded-full px-4 text-xs whitespace-nowrap"
                            >
                                הצטרף עכשיו
                            </Button>
                            <button
                                onClick={() => setShowSaleBanner(false)}
                                className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-white transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>

        <NewsletterSignupModal open={showNewsletterModal} onClose={() => setShowNewsletterModal(false)} />
        </div>
    );
}