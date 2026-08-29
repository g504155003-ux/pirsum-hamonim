import React, { useState, useEffect, useRef } from 'react';
import { 
  Search,
  X,
  MapPin,
  Navigation,
  ListFilter,
  ArrowUpDown,
  Loader2,
  Building2,
  LayoutGrid,
  ChevronDown
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { isBusinessSubscriptionActive } from '@/lib/businessSubscriptionUtils';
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
    const [searchTerm, setSearchTerm] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [results, setResults] = useState([]);
    const [showSaleBanner, setShowSaleBanner] = useState(false);
    const [showNewsletterModal, setShowNewsletterModal] = useState(false);
    const containerRef = useRef(null);
    const navigate = useNavigate();

    // Shared query with Home Page - same queryKey & staleTime = single shared cache, no double-fetch
    const { data: allBusinesses = [], isLoading: isDataLoading } = useQuery({
        queryKey: ['activeBusinesses'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }, undefined, 1000),
        staleTime: 1000 * 60 * 5, // must match Home page
    });

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (searchTerm.length < 1) {
            setResults([]);
            setIsOpen(false);
            return;
        }

        // Client-side filtering
        const lowerQ = searchTerm.toLowerCase();
        const filtered = allBusinesses.filter(b => {
             // First check strict active criteria
             if (!isBusinessSubscriptionActive(b)) return false;

             // Then match search query
             return (
                b.name?.toLowerCase().includes(lowerQ) || 
                b.description?.toLowerCase().includes(lowerQ) ||
                b.categories?.some(c => c?.toLowerCase().includes(lowerQ))
             );
        }).slice(0, 8);
        
        setResults(filtered);
        if (filtered.length > 0) {
            setIsOpen(true);
        }
    }, [searchTerm, allBusinesses]);

    const isLoading = isDataLoading && searchTerm.length >= 1;

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchTerm.trim()) {
            setIsOpen(false);
            navigate(`${createPageUrl("Search")}?q=${encodeURIComponent(searchTerm)}`);
        }
    };

    const hasActiveFilters = selectedCategories?.length > 0 || selectedCities?.length > 0 || showNewThisWeek || showWithWebsite || showOnSale;

    const clearFilters = () => {
        if (showNewThisWeek && onToggleNewThisWeek) onToggleNewThisWeek();
        if (showWithWebsite && onToggleWithWebsite) onToggleWithWebsite();
        if (showOnSale && onToggleOnSale) onToggleOnSale();
        onSelectCategory([]);
        onSelectCity([]);
        setSearchTerm('');
        setResults([]);
        setIsOpen(false);
    };

    return (
        <div id="tour-categories-bar" className="sticky top-16 md:top-28 lg:top-20 z-30 bg-white/95 backdrop-blur-xl border-b border-slate-200/60 shadow-sm transition-all duration-300 supports-[backdrop-filter]:bg-white/80">
            <div className="container mx-auto px-4 py-4">
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-4">
                    
                    {/* Search Bar */}
                    <div ref={containerRef} className="relative flex-grow lg:flex-grow-0 lg:w-1/4">
                        <form onSubmit={handleSearch} className="relative">
                            <Input
                                type="text"
                                placeholder="חיפוש עסק..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onFocus={() => searchTerm.length >= 2 && setIsOpen(true)}
                                className="w-full pr-11 pl-5 h-11 rounded-full border-slate-200 bg-white focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all shadow-sm hover:shadow-md hover:border-teal-200 text-base"
                            />
                            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        </form>

                        <AnimatePresence>
                            {isOpen && (results.length > 0 || isLoading || searchTerm.length >= 2) && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 10 }}
                                    className="absolute top-full mt-2 w-full bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden z-50"
                                >
                                    {isLoading ? (
                                        <div className="p-4 flex justify-center text-slate-400">
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                        </div>
                                    ) : results.length > 0 ? (
                                        <div className="py-2 max-h-[300px] overflow-y-auto">
                                            {results.map((business) => (
                                                <div
                                                    key={business.id}
                                                    onClick={() => {
                                                        const queryName = business.name ? `&name=${encodeURIComponent(business.name.replace(/\s+/g, '-'))}` : '';
                                                        navigate(`${createPageUrl("Business")}?id=${business.id}${queryName}`);
                                                        setIsOpen(false);
                                                        setSearchTerm('');
                                                    }}
                                                    className="px-4 py-3 hover:bg-slate-50 cursor-pointer flex items-center gap-3 transition-colors border-b border-slate-50 last:border-0"
                                                >
                                                    <div className="w-8 h-8 bg-teal-50 rounded-lg flex items-center justify-center flex-shrink-0 text-teal-600">
                                                        {business.image_urls?.[0] ? (
                                                            <img src={business.image_urls[0]} alt="" className="w-full h-full object-cover rounded-lg" />
                                                        ) : (
                                                            <Building2 className="w-4 h-4" />
                                                        )}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="font-bold text-slate-800 text-sm truncate">{business.name}</div>
                                                        <div className="text-xs text-slate-500 truncate flex items-center gap-1">
                                                            {business.categories?.[0]} • {business.locations?.[0] || 'כל הארץ'}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                            <div className="flex border-t border-slate-100">
                                                <div 
                                                    onClick={handleSearch}
                                                    className="flex-1 px-4 py-2 bg-slate-50 text-center text-xs font-bold text-teal-600 cursor-pointer hover:bg-slate-100 transition-colors border-l border-slate-100"
                                                >
                                                    צפה בכל התוצאות
                                                </div>
                                                <div 
                                                    onClick={() => {
                                                        setIsOpen(false);
                                                        navigate(`${createPageUrl("AgentSearch")}?q=${encodeURIComponent(searchTerm)}`);
                                                    }}
                                                    className="flex-1 px-4 py-2 bg-slate-50 text-center text-xs font-bold text-teal-600 cursor-pointer hover:bg-slate-100 transition-colors"
                                                >
                                                    חיפוש חכם 🤖
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        searchTerm.length >= 2 && (
                                            <div
                                                onClick={() => {
                                                    setIsOpen(false);
                                                    navigate(`${createPageUrl("AgentSearch")}?q=${encodeURIComponent(searchTerm)}`);
                                                }}
                                                className="p-4 text-center cursor-pointer hover:bg-slate-50 transition-colors"
                                            >
                                                <div className="text-sm font-medium text-slate-700 mb-1">
                                                    לא נמצאו תוצאות ישירות ל-"{searchTerm}"
                                                </div>
                                                <div className="flex items-center justify-center gap-2 text-teal-600 text-sm font-bold bg-teal-50 py-2 px-4 rounded-full mx-auto w-fit">
                                                    <Search className="w-4 h-4" />
                                                    לחץ לחיפוש חכם 🤖
                                                </div>
                                                <div className="text-[10px] text-slate-400 mt-2">
                                                    נחפש גם בתיאורים, מסמכים ואתרי העסקים
                                                </div>
                                            </div>
                                        )
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Filters Group */}
                    <div className="flex flex-1 gap-3 overflow-x-auto py-3 lg:py-0 px-1 scrollbar-hide items-center min-w-0">


                        {/* Category Filter - toggle sticky sidebar */}
                        <Button
                            variant={categorySidebarOpen ? "default" : "outline"}
                            onClick={onToggleCategorySidebar}
                            className={`rounded-full h-11 px-6 font-bold shadow-sm transition-all whitespace-nowrap flex items-center gap-2 shrink-0 ${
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
                        <div className="w-[180px] shrink-0">
                            <MultiSelectFilter
                                options={cities}
                                selectedValues={selectedCities}
                                onChange={onSelectCity}
                                placeholder="כל הארץ"
                                searchPlaceholder="חפש עיר..."
                                emptyMessage="לא נמצאו ערים"
                                className="rounded-full h-11"
                            />
                        </div>

                        {/* Sort Select */}
                        <Select 
                            value={sortBy || "recommended"} 
                            onValueChange={onSortChange}
                        >
                            <SelectTrigger className="w-[150px] h-11 rounded-full border-slate-200 bg-white hover:bg-slate-50 shadow-sm hover:shadow-md text-right transition-all duration-200 hover:border-teal-200 text-slate-600" dir="rtl">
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
                            className={`rounded-full h-11 px-6 font-bold shadow-sm transition-all ${sortBy === 'grouped_categories' ? 'bg-teal-600 hover:bg-teal-700 text-white' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-teal-600 hover:border-teal-200'}`}
                        >
                            לפי קטגוריות
                        </Button>

                        {/* Sort by Distance Button */}
                        <Button
                            variant={sortBy === 'distance' ? "default" : "outline"}
                            onClick={onSortByDistance}
                            disabled={distanceLoading}
                            className={`rounded-full h-11 px-6 font-extrabold shadow-sm transition-all whitespace-nowrap flex items-center gap-2 ${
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
                                className={`rounded-full h-11 px-6 font-bold shadow-sm transition-all whitespace-nowrap ${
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
                                className={`rounded-full h-11 px-6 font-bold shadow-sm transition-all ${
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
                            className={`rounded-full h-11 px-6 font-bold shadow-sm transition-all whitespace-nowrap ${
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