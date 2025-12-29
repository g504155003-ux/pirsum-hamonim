import React, { useState, useEffect, useMemo, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useLocation } from 'react-router-dom';
import BusinessCard from '@/components/BusinessCard';
import BusinessDetails from '@/components/BusinessDetails';
import HeroSection from '@/components/home/HeroSection';
import SearchHeader from '@/components/home/SearchHeader';

import CategoryBar from '@/components/home/CategoryBar';
import { Loader2, Eye, TrendingUp, Star, ChevronDown, ChevronUp, Home as HomeIcon, Heart, LayoutDashboard, Image, LogIn } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { differenceInDays, addDays } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { createPageUrl } from '@/utils';


export default function HomePage() {
    const location = useLocation();
    const [businesses, setBusinesses] = useState([]);
    const [selectedBusiness, setSelectedBusiness] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCities, setSelectedCities] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [allCities, setAllCities] = useState([]);
    const [allCategories, setAllCategories] = useState([]);
    const [sortOption, setSortOption] = useState('recipients');
    const [showScrollButton, setShowScrollButton] = useState(false);
    const [showFloatingFooter, setShowFloatingFooter] = useState(false);
    const [showTopButton, setShowTopButton] = useState(false);
    const [showFloatingHeader, setShowFloatingHeader] = useState(false);
    const [user, setUser] = useState(null);

    const [recommendationCounts, setRecommendationCounts] = useState({});

    useEffect(() => {
        base44.auth.me()
            .then(setUser)
            .catch(() => setUser(null));
    }, []);

    const isBusinessActive = (business) => {
        if (!business.is_active) return false;
        
        // אם אין תאריך התחלה, בודקים אם המנהל הזין מיילים ידנית
        if (!business.current_month_start_date) {
            // אם יש total_recipients_sent, אז המנהל הזין ידנית והעסק צריך להיות גלוי
            return (business.total_recipients_sent || 0) > 0;
        }

        const monthStart = new Date(business.current_month_start_date);
        const savedRecipients = business.saved_recipients_for_next_month || 0;
        const extraDays = Math.floor(savedRecipients / 7) * 30;
        const monthEnd = addDays(monthStart, 30 + extraDays);
        const daysRemaining = differenceInDays(monthEnd, new Date());

        return daysRemaining > 0;
    };

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                const [activeBusinesses, allRecommendations] = await Promise.all([
                    base44.entities.Business.filter({ is_active: true }).catch(() => []),
                    base44.entities.Recommendation.filter({ admin_approved: true, business_owner_approved: true }).catch(() => [])
                ]);
                
                const safeActiveBusinesses = (Array.isArray(activeBusinesses) ? activeBusinesses : []).filter(b => b && typeof b === 'object');
                
                const validBusinesses = safeActiveBusinesses.filter(isBusinessActive);
                const sortedBusinesses = validBusinesses.sort((a, b) => (b.total_recipients_sent || 0) - (a.total_recipients_sent || 0));
                setBusinesses(sortedBusinesses);

                // ספירת המלצות לכל עסק
                const counts = {};
                (Array.isArray(allRecommendations) ? allRecommendations : []).forEach(rec => {
                    if (rec && rec.business_id) {
                        counts[rec.business_id] = (counts[rec.business_id] || 0) + 1;
                    }
                });
                setRecommendationCounts(counts);

                const businessCities = new Set();
                const businessCategories = new Set();

                sortedBusinesses.forEach(business => {
                    if (business && Array.isArray(business.locations)) {
                        business.locations.forEach(location => {
                            if (typeof location === 'string' && location.trim() !== '') {
                                businessCities.add(location.trim());
                            }
                        });
                    }
                    if (business && Array.isArray(business.categories)) {
                        business.categories.forEach(category => {
                            if (typeof category === 'string' && category.trim() !== '') {
                                businessCategories.add(category.trim());
                            }
                        });
                    }
                });

                setAllCities(Array.from(businessCities).sort());
                setAllCategories(Array.from(businessCategories).sort());

            } catch (error) {
                console.error("Failed to fetch data:", error);
                setBusinesses([]);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, []);

    useEffect(() => {
        if (businesses.length === 0) return;

        const urlParams = new URLSearchParams(window.location.search);
        const businessIdFromUrl = urlParams.get('businessId');
        
        if (!businessIdFromUrl) {
            setSelectedBusiness(null);
        } else {
            const businessToShow = businesses.find(b => b.id === businessIdFromUrl);
            if (businessToShow && (!selectedBusiness || selectedBusiness.id !== businessIdFromUrl)) {
                handleViewBusiness(businessToShow);
            }
        }
    }, [location.search, businesses]);

    const filteredAndSortedBusinesses = useMemo(() => {
        let filtered = Array.isArray(businesses) ? [...businesses] : [];

        if (searchTerm && searchTerm.trim() !== '') {
            const term = searchTerm.trim().toLowerCase();
            filtered = filtered.filter(business => {
                if (!business) return false;
                const name = typeof business.name === 'string' ? business.name.toLowerCase() : '';
                const description = typeof business.description === 'string' ? business.description.toLowerCase() : '';
                return name.includes(term) || description.includes(term);
            });
        }

        if (Array.isArray(selectedCities) && selectedCities.length > 0) {
            filtered = filtered.filter(business => {
                if (!business || !Array.isArray(business.locations)) return false;
                return selectedCities.some(selectedCity =>
                    business.locations.some(location =>
                        typeof location === 'string' &&
                        location.trim().toLowerCase() === selectedCity.trim().toLowerCase()
                    )
                );
            });
        }

        if (Array.isArray(selectedCategories) && selectedCategories.length > 0) {
            filtered = filtered.filter(business => {
                if (!business || !Array.isArray(business.categories)) return false;
                return selectedCategories.some(selectedCategory =>
                    business.categories.some(category =>
                        typeof category === 'string' &&
                        category.trim().toLowerCase() === selectedCategory.trim().toLowerCase()
                    )
                );
            });
        }

        switch (sortOption) {
            case 'recipients':
                return filtered.sort((a, b) => (b.total_recipients_sent || 0) - (a.total_recipients_sent || 0));
            case 'newest':
                return filtered.sort((a, b) => new Date(b.created_date).getTime() - new Date(a.created_date).getTime());
            case 'most_viewed':
                return filtered.sort((a, b) => (b.view_count || 0) - (a.view_count || 0));
            case 'with_recommendations':
                return filtered.sort((a, b) => {
                    const aCount = recommendationCounts[a.id] || 0;
                    const bCount = recommendationCounts[b.id] || 0;
                    return bCount - aCount;
                });
            default:
                return filtered.sort((a, b) => (b.total_recipients_sent || 0) - (a.total_recipients_sent || 0));
        }
    }, [businesses, searchTerm, selectedCities, selectedCategories, sortOption, recommendationCounts]);

    const handleViewBusiness = async (business) => {
        if (!business) return;

        try {
            // טען את המשתמש הנוכחי כדי לבדוק אם הוא בעל העסק
            let currentUser = null;
            try {
                currentUser = await base44.auth.me();
            } catch (error) {
                // אם לא מחובר, currentUser יישאר null
                currentUser = null;
            }

            // Don't increment view count if the business owner is viewing their own business
            const shouldIncrementViews = !currentUser || currentUser.email !== business.created_by;

            if (shouldIncrementViews) {
                const newViewCount = (business.view_count || 0) + 1;
                await base44.entities.Business.update(business.id, { view_count: newViewCount });
                setSelectedBusiness({ ...business, view_count: newViewCount });
            } else {
                setSelectedBusiness(business);
            }
        } catch (error) {
            console.error("Failed to update view count:", error);
            setSelectedBusiness(business);
        }
    };

    const handleBackToList = () => {
        setSelectedBusiness(null);
        const url = new URL(window.location.href);
        url.searchParams.delete('businessId');
        window.history.pushState({}, '', url.toString());
    };

    const handleCityToggle = (city) => {
        setSelectedCities(prev => 
            prev.includes(city) 
                ? prev.filter(c => c !== city)
                : [...prev, city]
        );
    };

    const handleCategoryToggle = (category) => {
        setSelectedCategories(prev => 
            prev.includes(category) 
                ? prev.filter(c => c !== category)
                : [...prev, category]
        );
    };

    const clearAllFilters = () => {
        setSearchTerm('');
        setSelectedCities([]);
        setSelectedCategories([]);
        setSortOption('recipients');
    };

    const hasActiveFilters = selectedCities.length > 0 || selectedCategories.length > 0 || searchTerm;

    // מעקב אחרי גלילה להצגת כפתורי הגישה המהירה
    useEffect(() => {
        const handleScroll = () => {
            const scrolledToBottom = (window.innerHeight + window.scrollY) >= document.body.offsetHeight - 100;
            const scrolledFromTop = window.scrollY > 200;
            setShowScrollButton(scrolledFromTop && !scrolledToBottom);
            setShowTopButton(scrolledFromTop);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    if (selectedBusiness) {
        return <BusinessDetails business={selectedBusiness} onBack={handleBackToList} />;
    }

    return (
        <div className="min-h-screen -mt-8 -mx-4">
            {/* Hero Section */}
            <div className="px-4 pt-4">
                <HeroSection />
            </div>

            {/* Legend */}
            <div className="px-4 flex flex-wrap items-center justify-center gap-4 text-xs bg-white py-2 border-b border-gray-200">
                <span className="font-semibold text-gray-600">הסבר סימונים:</span>
                <div className="flex items-center gap-1">
                    <div className="bg-purple-100 text-purple-600 px-2 py-1 rounded-full font-bold flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        <span>5</span>
                    </div>
                    <span className="text-gray-500">צפיות</span>
                </div>
                <div className="flex items-center gap-1">
                    <div className="bg-blue-100 text-blue-600 px-2 py-1 rounded-full font-bold flex items-center gap-1">
                        <Image className="w-3 h-3" />
                        <span>+3</span>
                    </div>
                    <span className="text-gray-500">תמונות נוספות</span>
                </div>
                <div className="flex items-center gap-1">
                    <div className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full font-bold flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        <span>12</span>
                    </div>
                    <span className="text-gray-500">נמענים</span>
                </div>
                <div className="flex items-center gap-1">
                    <div className="bg-green-100 text-green-700 px-2 py-1 rounded-full font-bold flex items-center gap-1">
                        <Star className="w-3 h-3" />
                        <span>8</span>
                    </div>
                    <span className="text-gray-500">המלצות</span>
                </div>
            </div>

            {/* Category Bar */}
            {allCategories.length > 0 && (
                <CategoryBar
                    categories={allCategories}
                    selectedCategories={selectedCategories}
                    onCategoryClick={handleCategoryToggle}
                />
            )}

            {/* Main Content */}
            <div className="px-4 py-6">
                {/* Sticky Search Header */}
                <div className="sticky top-0 z-40 -mx-4 px-4 py-3 bg-gray-50/95 backdrop-blur-sm relative">
                    {/* כפתור גישה מהירה להדר */}
                    <AnimatePresence>
                        {showTopButton && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.8 }}
                                transition={{ duration: 0.3 }}
                                className="absolute -left-12 top-3 z-30"
                                onMouseEnter={() => setShowFloatingHeader(true)}
                                onMouseLeave={() => setShowFloatingHeader(false)}
                            >
                                <button
                                    className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-3 rounded-full shadow-xl hover:shadow-purple-500/50 hover:scale-110 transition-all duration-300"
                                    aria-label="הצג תפריט ניווט"
                                >
                                    <ChevronUp className="w-5 h-5" />
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <SearchHeader
                        searchTerm={searchTerm}
                        onSearchChange={setSearchTerm}
                        sortOption={sortOption}
                        onSortChange={setSortOption}
                        onClearSearch={() => setSearchTerm('')}
                        cities={allCities}
                        categories={allCategories}
                        selectedCities={selectedCities}
                        selectedCategories={selectedCategories}
                        onCityToggle={handleCityToggle}
                        onCategoryToggle={handleCategoryToggle}
                    />
                    
                    {/* Results indicator */}
                    {hasActiveFilters && (
                        <div className="mt-3 text-center">
                            <span className="inline-block bg-purple-100 text-purple-800 text-sm font-medium px-4 py-1.5 rounded-full">
                                נמצאו {filteredAndSortedBusinesses.length} עסקים
                            </span>
                        </div>
                    )}
                </div>

                {/* Business Grid */}
                <div className="mt-6">
                    <main className="w-full">
                        {isLoading ? (
                            <div className="flex justify-center items-center h-64">
                                <Loader2 className="h-12 w-12 animate-spin text-purple-500" />
                            </div>
                        ) : filteredAndSortedBusinesses.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                {filteredAndSortedBusinesses.map((business) =>
                                    business && business.id ? (
                                        <BusinessCard
                                            key={business.id}
                                            business={business}
                                            onViewBusiness={handleViewBusiness}
                                            recommendationCount={recommendationCounts[business.id] || 0}
                                        />
                                    ) : null
                                )}
                            </div>
                            ) : (
                            <div className="text-center py-16 px-6 bg-white rounded-3xl shadow-lg">
                                <div className="text-6xl mb-4">🔍</div>
                                <h3 className="text-2xl font-bold text-gray-700 mb-3">
                                    {hasActiveFilters ? 'לא נמצאו עסקים התואמים לחיפוש' : 'אין עסקים להצגה'}
                                </h3>
                                <p className="text-gray-500 mb-6">
                                    {hasActiveFilters ? 'נסה לשנות את הסינון או לחפש משהו אחר' : 'העסקים הראשונים יופיעו כאן בקרוב'}
                                </p>
                                {hasActiveFilters && (
                                    <button 
                                        onClick={clearAllFilters} 
                                        className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-bold transition-colors"
                                    >
                                        נקה סינונים
                                    </button>
                                )}
                            </div>
                                            )}
                                            </main>
                                            </div>
                            </div>

                            {/* כפתור גישה מהירה לפוטר */}
                            <AnimatePresence>
                                {showScrollButton && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: 20 }}
                                        transition={{ duration: 0.3 }}
                                        className="fixed bottom-6 left-6 z-50"
                                        onMouseEnter={() => setShowFloatingFooter(true)}
                                        onMouseLeave={() => setShowFloatingFooter(false)}
                                    >
                                        <button
                                            className="relative bg-gradient-to-r from-purple-500 to-purple-600 text-white p-4 rounded-full shadow-2xl hover:shadow-purple-500/50 hover:scale-110 transition-all duration-300"
                                            aria-label="הצג קישורים"
                                        >
                                            <ChevronDown className="w-6 h-6 animate-bounce" />
                                        </button>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* פוטר צף */}
                            <AnimatePresence>
                                {showFloatingFooter && (
                                    <motion.div
                                        initial={{ y: '100%' }}
                                        animate={{ y: 0 }}
                                        exit={{ y: '100%' }}
                                        transition={{ duration: 0.4, ease: 'easeOut' }}
                                        className="fixed bottom-0 left-0 right-0 z-40 bg-white shadow-2xl border-t-4 border-purple-500"
                                        onMouseEnter={() => setShowFloatingFooter(true)}
                                        onMouseLeave={() => setShowFloatingFooter(false)}
                                    >
                                        <div className="container mx-auto px-4 py-8">
                                            <div className="flex justify-center items-center gap-8 mb-4">
                                                <a href={createPageUrl("About")} className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors font-medium text-lg">
                                                    אודות
                                                </a>
                                                <a href={createPageUrl("FAQ")} className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors font-medium text-lg">
                                                    שאלות ותשובות
                                                </a>
                                                <a href={createPageUrl("Contact")} className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors font-medium text-lg">
                                                    צור קשר
                                                </a>
                                            </div>
                                            <p className="text-sm font-medium text-gray-500 text-center">&copy; {new Date().getFullYear()} פרסום המונים - לעסקים חרדיים. כל הזכויות שמורות.</p>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* הדר צף - זהה להדר הקבוע */}
                            <AnimatePresence>
                                {showFloatingHeader && (
                                    <motion.div
                                        initial={{ y: '-100%' }}
                                        animate={{ y: 0 }}
                                        exit={{ y: '-100%' }}
                                        transition={{ duration: 0.4, ease: 'easeOut' }}
                                        className="fixed top-0 left-0 right-0 z-50 bg-white shadow-2xl border-b border-gray-100"
                                        onMouseEnter={() => setShowFloatingHeader(true)}
                                        onMouseLeave={() => setShowFloatingHeader(false)}
                                    >
                                        <div className="container mx-auto px-4 py-4 flex justify-center items-center">
                                            <div className="flex items-center gap-8">
                                                <div className="flex items-center gap-4">
                                                    <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-3 rounded-2xl shadow-lg">
                                                        <span className="text-white text-2xl">🚀</span>
                                                    </div>
                                                    <div>
                                                        <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">פרסום המונים</h1>
                                                        <p className="text-sm text-gray-500 font-medium">לעסקים חרדיים - מפרסמים ומתפרסמים</p>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3">
                                                    <nav className="hidden md:flex items-center gap-2">
                                                        <a href={createPageUrl("Home")} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg">
                                                            <HomeIcon className="w-4 h-4" />
                                                            עמוד הבית
                                                        </a>
                                                        <a href={createPageUrl("Favorites")} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 text-gray-600 hover:bg-purple-50 hover:text-purple-600">
                                                            <Heart className="w-4 h-4" />
                                                            מועדפים
                                                        </a>
                                                        <a href={createPageUrl("Dashboard")} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 text-gray-600 hover:bg-purple-50 hover:text-purple-600">
                                                            <LayoutDashboard className="w-4 h-4" />
                                                            לוח בקרה
                                                        </a>
                                                    </nav>

                                                    <div className="md:hidden">
                                                        {user ? (
                                                            <Popover>
                                                                <PopoverTrigger asChild>
                                                                    <button className="p-2.5 rounded-xl bg-purple-100 text-purple-600">
                                                                        <LayoutDashboard className="w-6 h-6" />
                                                                    </button>
                                                                </PopoverTrigger>
                                                                <PopoverContent className="w-48 z-50" align="end">
                                                                    <div className="flex flex-col gap-2">
                                                                        <a href={createPageUrl("Dashboard")} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-purple-50 rounded-lg transition-colors">
                                                                            <LayoutDashboard className="w-5 h-5 text-purple-600" />
                                                                            <span className="font-semibold text-gray-700">לוח בקרה</span>
                                                                        </a>
                                                                        <a href={createPageUrl("Favorites")} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-purple-50 rounded-lg transition-colors">
                                                                            <Heart className="w-5 h-5 text-purple-600" />
                                                                            <span className="font-semibold text-gray-700">מועדפים</span>
                                                                        </a>
                                                                    </div>
                                                                </PopoverContent>
                                                            </Popover>
                                                        ) : (
                                                            <button 
                                                                onClick={() => base44.auth.redirectToLogin(window.location.href)}
                                                                className="p-2.5 rounded-xl bg-purple-100 text-purple-600"
                                                            >
                                                                <LogIn className="w-6 h-6" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                            </div>
                            );
                            }