import { coverOf } from '@/lib/topicCovers';
import { getPublicRecommendations } from '@/lib/publicRecommendations';
import React, { useState, useEffect, useMemo } from 'react';
import { useCommunities } from '@/lib/communities';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { searchBusinesses } from '@/lib/searchUtils';
import { detectSearchArea, businessServesArea } from '@/lib/searchArea';
import { Link, useLocation } from 'react-router-dom';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { 
    Search, Filter, MapPin, Star, LayoutGrid, List as ListIcon, 
    X, Loader2, Bot 
} from 'lucide-react';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import { Checkbox } from "@/components/ui/checkbox";
import BusinessCard from '@/components/BusinessCard';
import { motion } from 'framer-motion';
import { isBusinessSubscriptionActive } from '@/lib/businessSubscriptionUtils';
import { sortBusinessesImagesFirst } from '@/lib/promotionUtils';

const RESULTS_BATCH = 24;

// Simple List Item Component for List View
const BusinessListItem = ({ business, recommendationCount }) => {
    const imageUrl = coverOf(business);

    const locationText = business.locations?.join(', ') || 'כל הארץ';
    const categoryText = business.categories?.[0] || 'כללי';

    return (
        <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col sm:flex-row bg-white rounded-xl border border-slate-100 overflow-hidden hover:shadow-lg transition-all duration-300 group"
        >
            <div className="sm:w-48 h-48 sm:h-auto relative">
                <img src={imageUrl} alt={business.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute top-2 right-2 bg-white/90 px-2 py-0.5 rounded text-xs font-bold text-slate-800 sm:hidden">
                    {categoryText}
                </div>
            </div>
            <div className="p-4 flex flex-col flex-grow">
                <div className="flex justify-between items-start">
                    <div>
                        <div className="text-xs text-teal-600 font-bold mb-1 hidden sm:block">{categoryText}</div>
                        <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-600 transition-colors">{business.name}</h3>
                        <div className="flex items-center gap-1 text-slate-500 text-sm mt-1">
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{locationText}</span>
                        </div>
                    </div>
                    {recommendationCount > 0 && (
                        <div className="flex items-center gap-1 bg-amber-50 px-2 py-1 rounded-lg text-amber-600 text-xs font-bold">
                            <Star className="w-3.5 h-3.5 fill-amber-600" />
                            {recommendationCount}
                        </div>
                    )}
                </div>
                <p className="text-slate-600 text-sm mt-3 line-clamp-2 flex-grow">{business.description}</p>
                <div className="mt-4 pt-4 border-t border-slate-50 flex justify-end">
                    <Link to={createBusinessUrl(business.id, business.name)}>
                        <Button size="sm" className="bg-slate-900 hover:bg-slate-800">
                            צפה בפרטים
                        </Button>
                    </Link>
                </div>
            </div>
        </motion.div>
    );
};

export default function SearchPage() {
    const location = useLocation();
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
    useEffect(() => {
        const timeout = setTimeout(() => setDebouncedSearchTerm(searchTerm.trim()), 400);
        return () => clearTimeout(timeout);
    }, [searchTerm]);
    const [filteredBusinesses, setFilteredBusinesses] = useState([]);
    // the results open in batches: 300 cards in one column made the page endless on phones
    const [visibleCount, setVisibleCount] = useState(RESULTS_BATCH);
    useEffect(() => setVisibleCount(RESULTS_BATCH), [filteredBusinesses]);
    const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
    
    // Filter States
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [selectedCity, setSelectedCity] = useState('all');
    const [selectedCommunity, setSelectedCommunity] = useState('all');
    const communities = useCommunities();
    const [minRating, setMinRating] = useState(0);
    const [onlyWithRecommendations, setOnlyWithRecommendations] = useState(false);

    // Fetch Data with React Query
    const { data: businesses = [], isLoading: isBusinessesLoading } = useQuery({
        queryKey: ['activeBusinessesSearch'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }),
        staleTime: 1000 * 60 * 5,
    });

    const { data: allRecs = [] } = useQuery({
        queryKey: ['approvedRecommendationsSearch'],
        queryFn: () => getPublicRecommendations(),
        staleTime: 1000 * 60 * 5,
    });

    const { data: categories = [] } = useQuery({
        queryKey: ['categories'],
        queryFn: () => base44.entities.Category.list(),
        staleTime: 1000 * 60 * 60,
    });

    // רשימת ערים מלאה מהמאגר — לזיהוי אזור בשאילתה גם אם אין עסקים פעילים בה
    const { data: allCities = [] } = useQuery({
        queryKey: ['citiesList'],
        queryFn: () => base44.entities.City.list(),
        staleTime: 1000 * 60 * 60,
    });

    // ערים קיימות בפועל מתוך נתוני העסקים הפעילים
    const availableCities = useMemo(() => {
        const citySet = new Set();
        businesses.forEach(b => {
            (b.locations || []).forEach(loc => {
                if (loc && loc !== 'כל הארץ') citySet.add(loc);
            });
            (b.addresses || []).forEach(a => {
                if (a.city) citySet.add(a.city);
            });
        });
        return Array.from(citySet).sort();
    }, [businesses]);



    // Process Recommendations
    const recommendationCounts = useMemo(() => {
        const counts = {};
        allRecs.forEach(rec => {
            counts[rec.business_id] = (counts[rec.business_id] || 0) + 1;
        });
        return counts;
    }, [allRecs]);

    // מפה של business_id → טקסטי המלצות לחיפוש
    const recsByBusinessId = useMemo(() => {
        const map = {};
        allRecs.forEach(r => {
            if (!map[r.business_id]) map[r.business_id] = [];
            if (r.comment) map[r.business_id].push(r.comment);
        });
        return map;
    }, [allRecs]);

    // Initialize from URL
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const q = params.get('q');
        const cat = params.get('category');
        const city = params.get('city');
        
        if (q) setSearchTerm(q);
        if (cat) setSelectedCategory(cat);
        if (city) setSelectedCity(city);
    }, [location.search]);

    // All three search fields use the same validated V3 search API.
    const { data: smartSearchData, isFetching: isSmartSearching } = useQuery({
        queryKey: ['smartSearchV5', debouncedSearchTerm],
        queryFn: async () => {
            if (debouncedSearchTerm.length < 2) return null;
            try {
                const res = await base44.functions.invoke('smartSearchV5', { query: debouncedSearchTerm });
                if (res?.data?.search_version !== 2 || !Array.isArray(res?.data?.results)) {
                    return { failed: true, results: [], contentResults: [] };
                }
                return { results: res.data.results, contentResults: res.data.contentResults || [] };
            } catch (err) {
                console.error('Smart search V3 failed', err);
                return { failed: true, results: [], contentResults: [] };
            }
        },
        enabled: debouncedSearchTerm.length >= 2,
        staleTime: 1000 * 60 * 3,
    });
    const isPendingQuery = searchTerm.trim().length >= 2 && searchTerm.trim() !== debouncedSearchTerm;
    const activeSmartData = isPendingQuery ? null : smartSearchData;
    const smartSearchResults = useMemo(() => activeSmartData?.results || [], [activeSmartData]);
    const contentResults = useMemo(() => activeSmartData?.contentResults || [], [activeSmartData]);
    // התאמה מיידית לפי שם / קטגוריה / תיאור — מוצגת מיד, והדירוג החכם מתווסף ברקע
    const lexicalResults = useMemo(() => {
        const q = searchTerm.trim();
        if (q.length < 2) return [];
        const active = businesses.filter(isBusinessSubscriptionActive);
        return searchBusinesses(active, q, recsByBusinessId).map(r => r.business);
    }, [businesses, searchTerm, recsByBusinessId]);
    const isSmartSearchingInBackground = searchTerm.trim().length >= 2 && Boolean(isPendingQuery || isSmartSearching);
    const isLoading = isBusinessesLoading;
    const searchFailed = searchTerm.trim().length >= 2 && activeSmartData?.failed === true;

    // Filter Logic
    useEffect(() => {
        // Subscription filter — only show businesses with active subscription
        const activeBusinesses = businesses.filter(isBusinessSubscriptionActive);
        let result = activeBusinesses;

        // זיהוי אזור בשאילתה (למשל "עיצוב פירות בירושלים") — מהות החיפוש בלי האזור
        const areaInfo = detectSearchArea(searchTerm, [...availableCities, ...allCities.map(c => c.name)]);

        // Server V3 performs publication eligibility, semantic matching and ranking.
        // Never add unrelated lexical fallback hits or recheck missing internal subscription fields.
        if (searchTerm.trim().length >= 2) {
            // התוצאות המיידיות מוצגות תמיד; הדירוג החכם מוסיף סדר ומשלים עסקים שלא נמצאו מקומית
            const smartIds = new Set(smartSearchResults.map(b => b.id));
            result = [
                ...smartSearchResults,
                ...lexicalResults.filter(b => !smartIds.has(b.id)),
            ];
            if (areaInfo) result = result.filter(b => businessServesArea(b, areaInfo.location));
        }

        // Category
        if (selectedCategory && selectedCategory !== 'all') {
            result = result.filter(b => b.categories?.includes(selectedCategory));
        }

        // City
        if (selectedCity && selectedCity !== 'all') {
            result = result.filter(b => 
                b.locations?.includes('כל הארץ') || 
                b.locations?.includes('ארצי') ||
                b.locations?.includes(selectedCity) || 
                b.addresses?.some(a => a.city === selectedCity)
            );
        }

        // Community
        if (selectedCommunity && selectedCommunity !== 'all') {
            result = result.filter(b => (b.communities || []).includes(selectedCommunity));
        }

        // Rating
        if (minRating > 0) {
            result = result.filter(b => (recommendationCounts[b.id] || 0) >= minRating); 
        }

        if (onlyWithRecommendations) {
            result = result.filter(b => (recommendationCounts[b.id] || 0) > 0);
        }

        setFilteredBusinesses(searchTerm.trim().length >= 2 ? result : sortBusinessesImagesFirst(result));
        }, [searchTerm, selectedCategory, selectedCity, selectedCommunity, minRating, onlyWithRecommendations, businesses, recommendationCounts, smartSearchResults, lexicalResults, recsByBusinessId, availableCities, allCities]);

        const activeFiltersCount = [
        selectedCategory !== 'all',
        selectedCity !== 'all',
        selectedCommunity !== 'all',
        minRating > 0,
        onlyWithRecommendations
        ].filter(Boolean).length;

    const clearFilters = () => {
        setSelectedCategory('all');
        setSelectedCity('all');
        setSelectedCommunity('all');
        setMinRating(0);
        setSearchTerm('');
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-20">
            {/* Header / Search Bar */}
            <div className="bg-white border-b border-slate-200 md:sticky md:top-[112px] lg:top-[131px] z-30 shadow-sm">
                <div className="container mx-auto px-4 py-3">
                    <div className="flex flex-col lg:flex-row gap-3 items-center">
                        <div className="relative flex-grow w-full">
                            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                            <Input 
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="חפש עסק, תחום או בעל מקצוע..." 
                                className="pr-9 h-10 text-base bg-slate-50 border-slate-200 focus:bg-white transition-all"
                            />
                            {searchTerm && (
                                <button 
                                    onClick={() => setSearchTerm('')}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            )}
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:shrink-0 lg:flex-nowrap">
                            {/* Mobile Filter Sheet */}
                            <Sheet>
                                <SheetTrigger asChild>
                                    <Button variant="outline" className="flex-1 md:hidden gap-2 h-10">
                                        <Filter className="w-4 h-4" />
                                        סינון {activeFiltersCount > 0 && `(${activeFiltersCount})`}
                                    </Button>
                                </SheetTrigger>
                                <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-2xl">
                                    <SheetHeader>
                                        <SheetTitle>סינון מתקדם</SheetTitle>
                                    </SheetHeader>
                                    <div className="py-6 space-y-6 pb-2">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium">קטגוריה</label>
                                            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="בחר קטגוריה" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="all">כל הקטגוריות</SelectItem>
                                                    {categories.map(c => (
                                                        <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium">עיר</label>
                                            <Select value={selectedCity} onValueChange={setSelectedCity}>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="בחר עיר" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="all">כל הארץ</SelectItem>
                                                    {availableCities.map(city => (
                                                        <SelectItem key={city} value={city}>{city}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-sm font-medium">קהילה</label>
                                            <Select value={selectedCommunity} onValueChange={setSelectedCommunity}>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="בחר קהילה" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="all">כל הקהילות</SelectItem>
                                                    {communities.map(c => (
                                                        <SelectItem key={c} value={c}>{c}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="space-y-4 pt-4 border-t">
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <Checkbox 
                                                    id="has-recs" 
                                                    checked={onlyWithRecommendations}
                                                    onCheckedChange={setOnlyWithRecommendations}
                                                />
                                                <label
                                                    htmlFor="has-recs"
                                                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                                >
                                                    רק עסקים עם המלצות
                                                </label>
                                            </div>
                                        </div>
                                        <SheetClose asChild>
                                            <Button className="h-12 w-full rounded-full bg-[#11457a] text-base font-bold text-white hover:bg-[#0d3866]">הצגת {filteredBusinesses.length} עסקים</Button>
                                        </SheetClose>
                                        </div>
                                        </SheetContent>
                            </Sheet>

                            {/* Desktop Filters are inline below or separate? Inline for now */}
                            
                            <div className="hidden md:flex flex-wrap gap-2 lg:flex-nowrap">
                                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                                    <SelectTrigger className="w-[160px] h-10">
                                        <SelectValue placeholder="קטגוריה" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">כל הקטגוריות</SelectItem>
                                        {categories.map(c => (
                                            <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                <Select value={selectedCity} onValueChange={setSelectedCity}>
                                    <SelectTrigger className="w-[160px] h-10">
                                        <SelectValue placeholder="עיר" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">כל הארץ</SelectItem>
                                        {availableCities.map(city => (
                                            <SelectItem key={city} value={city}>{city}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                <Select value={selectedCommunity} onValueChange={setSelectedCommunity}>
                                    <SelectTrigger className="w-[160px] h-10">
                                        <SelectValue placeholder="קהילה" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">כל הקהילות</SelectItem>
                                        {communities.map(c => (
                                            <SelectItem key={c} value={c}>{c}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                <div className="flex items-center space-x-2 space-x-reverse px-3 border rounded-md bg-white">
                                    <Checkbox 
                                        id="has-recs-desktop" 
                                        checked={onlyWithRecommendations}
                                        onCheckedChange={setOnlyWithRecommendations}
                                    />
                                    <label
                                        htmlFor="has-recs-desktop"
                                        className="text-sm font-medium leading-none cursor-pointer whitespace-nowrap"
                                    >
                                        עם המלצות
                                    </label>
                                </div>
                                </div>

                            <div className="bg-slate-100 p-1 rounded-lg flex items-center h-10">
                                <button 
                                    onClick={() => setViewMode('grid')}
                                    className={`p-2 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white shadow text-teal-600' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    <LayoutGrid className="w-5 h-5" />
                                </button>
                                <button 
                                    onClick={() => setViewMode('list')}
                                    className={`p-2 rounded-md transition-all ${viewMode === 'list' ? 'bg-white shadow text-teal-600' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    <ListIcon className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    </div>
                    
                    {/* Active Filters Display */}
                    {activeFiltersCount > 0 && (
                        <div className="flex flex-wrap gap-2 mt-4 items-center">
                            <span className="text-sm text-slate-500 ml-2">מסננים פעילים:</span>
                            {selectedCategory !== 'all' && (
                                <div className="bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 border border-teal-100">
                                    {selectedCategory}
                                    <button onClick={() => setSelectedCategory('all')} className="hover:text-teal-900"><X className="w-3 h-3" /></button>
                                </div>
                            )}
                            {selectedCity !== 'all' && (
                                <div className="bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 border border-teal-100">
                                    {selectedCity}
                                    <button onClick={() => setSelectedCity('all')} className="hover:text-teal-900"><X className="w-3 h-3" /></button>
                                </div>
                            )}
                            <button onClick={clearFilters} className="text-sm text-red-500 hover:underline mr-auto">
                                נקה הכל
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Results */}
            <main className="container mx-auto px-4 py-8">
                {isLoading ? (
                    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4 text-center">
                        <LoadingSpinner size="lg" className="text-teal-600" />
                        <p className="text-lg text-slate-600 font-medium animate-pulse">מחפשים לכם את העסק המתאים....</p>
                    </div>
                ) : (
                    <>
                        <div className="mb-6 text-slate-500 flex items-center gap-2">
                            <span>נמצאו {filteredBusinesses.length} עסקים</span>
                            {isSmartSearchingInBackground && (
                                <span className="flex items-center gap-1.5 text-xs text-teal-600">
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    משפרים את הדירוג...
                                </span>
                            )}
                        </div>

                        {filteredBusinesses.length > 0 ? (
                            <div className={
                                viewMode === 'grid' 
                                    ? "grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6" 
                                    : "flex flex-col gap-4 max-w-4xl mx-auto"
                            }>
                                {filteredBusinesses.slice(0, visibleCount).map(business => (
                                    viewMode === 'grid' ? (
                                        <BusinessCard 
                                            key={business.id} 
                                            business={business} 
                                            recommendationCount={recommendationCounts[business.id] || 0}
                                        />
                                    ) : (
                                        <BusinessListItem 
                                            key={business.id}
                                            business={business}
                                            recommendationCount={recommendationCounts[business.id] || 0}
                                        />
                                    )
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm max-w-2xl mx-auto">
                                <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                                    <Search className="w-10 h-10 text-slate-300" />
                                </div>
                                <h3 className="text-xl font-bold text-slate-900 mb-2">{searchFailed ? 'החיפוש אינו זמין כרגע' : 'לא נמצאו תוצאות מתאימות'}</h3>
                                <p className="text-slate-500">
                                    {searchFailed ? 'אירעה תקלה זמנית, נסה שוב. לא נציג תוצאות שלא עברו בדיקת התאמה.' : 'נסה לנסח מחדש את הבקשה או להסיר חלק מהמסננים.'}
                                </p>
                                <Button onClick={clearFilters} variant="link" className="mt-4 text-teal-600">
                                    נקה את כל המסננים
                                </Button>
                            </div>
                        )}

                        {filteredBusinesses.length > visibleCount && (
                            <div className="mt-8 text-center">
                                <Button onClick={() => setVisibleCount((n) => n + RESULTS_BATCH)} variant="outline" className="h-12 w-full rounded-full px-8 text-base font-bold sm:w-auto">
                                    הצגת עוד עסקים ({filteredBusinesses.length - visibleCount})
                                </Button>
                            </div>
                        )}

                        {/* CTA עוזר חכם */}
                        <Link to={`/AgentSearch?q=${encodeURIComponent(searchTerm)}`} className="mt-8 flex flex-wrap items-center gap-3 bg-gradient-to-l from-teal-50 to-white border border-teal-200 rounded-2xl p-4 hover:shadow-md transition-all group">
                            <div className="w-11 h-11 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center flex-shrink-0">
                                <Bot className="w-6 h-6" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="font-bold text-slate-800 group-hover:text-teal-700">לא מצאתם בדיוק את מה שחיפשתם?</div>
                                <div className="text-sm text-slate-500">העוזר החכם שלנו יחפש עמוק וימצא גם את מה שהחיפוש הרגיל מפספס 🤖</div>
                            </div>
                            <div className="w-full rounded-full bg-[#11457a] py-3 text-center text-white font-bold text-sm whitespace-nowrap sm:w-auto sm:bg-transparent sm:py-0 sm:text-[#11457a]">לעוזר החכם ←</div>
                        </Link>

                        {/* דפי תוכן נוספים מתוך האתר */}
                        {contentResults.length > 0 && (
                            <div className="mt-8">
                                <h2 className="text-lg font-bold text-slate-800 mb-3">דפים נוספים באתר</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                    {contentResults.map((c, i) => (
                                        <Link key={i} to={c.url} className="flex items-center gap-3 bg-white rounded-xl border border-slate-100 p-3 hover:shadow-md hover:border-teal-200 transition-all group">
                                            <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center flex-shrink-0">
                                                <LayoutGrid className="w-4 h-4" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="text-sm font-bold text-slate-800 group-hover:text-teal-600 truncate">{c.title}</div>
                                                <div className="text-xs text-slate-500 truncate">{c.subtitle} · {c.type}</div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}