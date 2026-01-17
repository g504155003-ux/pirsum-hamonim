import React, { useState, useEffect, useMemo, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useLocation, Link } from 'react-router-dom';
import BusinessCard from '@/components/BusinessCard';

import HeroSection from '@/components/home/HeroSection';
import SearchHeader from '@/components/home/SearchHeader';

import CategoryBar from '@/components/home/CategoryBar';
import { Loader2, Eye, TrendingUp, Star, ChevronDown, ChevronUp, Home as HomeIcon, Heart, LayoutDashboard, Image, LogIn, Info, Shield, HelpCircle, Mail, Rocket, User as UserIcon } from 'lucide-react';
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

    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCities, setSelectedCities] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [allCities, setAllCities] = useState([]);
    const [allCategories, setAllCategories] = useState([]);
    const [sortOption, setSortOption] = useState('recipients');
    const [showNewOnly, setShowNewOnly] = useState(false);
    const [showScrollButton, setShowScrollButton] = useState(false);
    const [showFloatingFooter, setShowFloatingFooter] = useState(false);
    const [showTopButton, setShowTopButton] = useState(false);
    const [showFloatingHeader, setShowFloatingHeader] = useState(false);
    const [user, setUser] = useState(null);
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);

    const [recommendationCounts, setRecommendationCounts] = useState({});

    useEffect(() => {
        base44.auth.me()
            .then(setUser)
            .catch(() => setUser(null))
            .finally(() => setIsCheckingAuth(false));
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



    // בדיקה האם יש עסקים חדשים מהשבוע
    const hasNewBusinessesThisWeek = useMemo(() => {
        if (!Array.isArray(businesses)) return false;
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        return businesses.some(business => {
            if (!business || !business.created_date) return false;
            const createdDate = new Date(business.created_date);
            return createdDate >= sevenDaysAgo;
        });
    }, [businesses]);

    const filteredAndSortedBusinesses = useMemo(() => {
        let filtered = Array.isArray(businesses) ? [...businesses] : [];

        if (searchTerm && searchTerm.trim() !== '') {
            const term = searchTerm.trim().toLowerCase();
            filtered = filtered.map(business => {
                if (!business) return business;
                const name = typeof business.name === 'string' ? business.name.toLowerCase() : '';
                const description = typeof business.description === 'string' ? business.description.toLowerCase() : '';
                const detailedDescription = typeof business.detailed_description === 'string' ? business.detailed_description.toLowerCase() : '';

                const foundInName = name.includes(term);
                const foundInDescription = description.includes(term);
                const foundInDetailed = detailedDescription.includes(term);

                if (foundInName || foundInDescription || foundInDetailed) {
                    return {
                        ...business,
                        _searchFoundInDetailed: foundInDetailed && !foundInName && !foundInDescription
                    };
                }
                return null;
            }).filter(b => b !== null);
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

        // סינון עסקים חדשים משבוע האחרון
        if (showNewOnly) {
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            filtered = filtered.filter(business => {
                if (!business || !business.created_date) return false;
                const createdDate = new Date(business.created_date);
                return createdDate >= sevenDaysAgo;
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
    }, [businesses, searchTerm, selectedCities, selectedCategories, sortOption, recommendationCounts, showNewOnly]);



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
        setShowNewOnly(false);
    };

    const hasActiveFilters = selectedCities.length > 0 || selectedCategories.length > 0 || searchTerm || showNewOnly;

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
                                className="fixed top-32 md:top-20 left-6 z-50"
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
                        showNewOnly={showNewOnly}
                        onToggleNewOnly={() => setShowNewOnly(!showNewOnly)}
                        hasNewBusinessesThisWeek={hasNewBusinessesThisWeek}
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
                                        <div className="container mx-auto px-4 py-8 text-center text-gray-500">
                                            <div className="flex justify-center items-center gap-8 mb-6">
                                                <a href={createPageUrl("About")} className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors font-medium">
                                                    <Info className="w-5 h-5" />
                                                    אודות
                                                </a>
                                                <a href={createPageUrl("PrivacyPolicy")} className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors font-medium">
                                                    <Shield className="w-5 h-5" />
                                                    מדיניות פרטיות
                                                </a>
                                                <a href={createPageUrl("TermsOfService")} className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors font-medium">
                                                    <Shield className="w-5 h-5" />
                                                    תקנון האתר
                                                </a>
                                                <a href={createPageUrl("FAQ")} className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors font-medium">
                                                    <HelpCircle className="w-5 h-5" />
                                                    שאלות ותשובות
                                                </a>
                                                <a href={createPageUrl("Contact")} className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors font-medium">
                                                    <Mail className="w-5 h-5" />
                                                    צור קשר
                                                </a>
                                            </div>
                                            <p className="text-sm font-medium">&copy; {new Date().getFullYear()} פרסום המונים - לעסקים חרדיים. כל הזכויות שמורות.</p>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            {/* הדר צף - העתק מדויק מהדר הקבוע */}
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
                                        <div className="container mx-auto px-3 py-2 md:py-4 flex justify-between items-center">
                                            <Link to={createPageUrl("Home")} className="flex items-center gap-2 md:gap-4 cursor-pointer">
                                                <div className="bg-gradient-to-r from-purple-500 to-purple-600 p-2 md:p-3 rounded-xl md:rounded-2xl shadow-lg">
                                                    <Rocket className="text-white w-5 h-5 md:w-7 md:h-7" />
                                                </div>
                                                <div>
                                                    <h1 className="text-lg md:text-2xl font-bold bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">פרסום המונים</h1>
                                                    <p className="text-xs md:text-sm text-gray-500 font-medium hidden sm:block">לעסקים חרדיים - מפרסמים ומתפרסמים</p>
                                                </div>
                                            </Link>

                                            <nav className="hidden md:flex items-center gap-2">
                                                <Link
                                                    to={createPageUrl("Home")}
                                                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg"
                                                >
                                                    <HomeIcon className="w-4 h-4" />
                                                    עמוד הבית
                                                </Link>
                                                <Link
                                                    to={createPageUrl("Favorites")}
                                                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 text-gray-600 hover:bg-purple-50 hover:text-purple-600"
                                                >
                                                    <Heart className="w-4 h-4" />
                                                    מועדפים
                                                </Link>

                                                {user && (
                                                    <Link
                                                        to={createPageUrl("Dashboard")}
                                                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 text-gray-600 hover:bg-purple-50 hover:text-purple-600"
                                                    >
                                                        <LayoutDashboard className="w-4 h-4" />
                                                        לוח בקרה
                                                    </Link>
                                                )}

                                                {user && user.role === 'admin' && (
                                                    <Link
                                                        to={createPageUrl("Admin")}
                                                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 text-gray-600 hover:bg-red-50 hover:text-red-600"
                                                    >
                                                        <Shield className="w-4 h-4" />
                                                        ניהול
                                                    </Link>
                                                )}
                                            </nav>

                                            <div className="flex items-center gap-3">
                                                {!isCheckingAuth && (
                                                    <>
                                                        {user ? (
                                                            <>
                                                                <Link to={createPageUrl("Dashboard")} className="md:hidden">
                                                                    <button className="btn-primary px-4 py-2 rounded-xl text-xs font-bold">
                                                                        פרסם עסק
                                                                    </button>
                                                                </Link>
                                                                <div className="hidden md:flex items-center gap-3">
                                                                    <Link to={createPageUrl("Dashboard")}>
                                                                        <button className="btn-primary px-6 py-2.5 rounded-xl text-sm font-bold">
                                                                            פרסם עסק
                                                                        </button>
                                                                    </Link>
                                                                    <div className="flex items-center gap-2 px-4 py-2 bg-purple-50 rounded-xl">
                                                                        <UserIcon className="w-4 h-4 text-purple-600" />
                                                                        <span className="text-sm font-semibold text-purple-600">{user.full_name}</span>
                                                                    </div>
                                                                    <button 
                                                                        onClick={() => base44.auth.logout()} 
                                                                        className="text-sm text-gray-600 hover:text-gray-800 font-medium"
                                                                    >
                                                                        התנתק
                                                                    </button>
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <div className="hidden md:flex items-center gap-2">
                                                                <button 
                                                                    onClick={() => base44.auth.redirectToLogin(window.location.href)} 
                                                                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
                                                                >
                                                                    <LogIn className="w-4 h-4" />
                                                                    התחבר / הירשם
                                                                </button>
                                                                <Link to={createPageUrl("Dashboard")}>
                                                                    <button className="btn-primary px-6 py-2.5 rounded-xl text-sm font-bold">
                                                                        פרסם עסק
                                                                    </button>
                                                                </Link>
                                                            </div>
                                                        )}
                                                    </>
                                                )}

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
                                                                    <Link to={createPageUrl("Dashboard")}>
                                                                        <button className="w-full flex items-center gap-3 px-4 py-3 hover:bg-purple-50 rounded-lg transition-colors">
                                                                            <LayoutDashboard className="w-5 h-5 text-purple-600" />
                                                                            <span className="font-semibold text-gray-700">לוח בקרה</span>
                                                                        </button>
                                                                    </Link>
                                                                    <Link to={createPageUrl("Favorites")}>
                                                                        <button className="w-full flex items-center gap-3 px-4 py-3 hover:bg-purple-50 rounded-lg transition-colors">
                                                                            <Heart className="w-5 h-5 text-purple-600" />
                                                                            <span className="font-semibold text-gray-700">מועדפים</span>
                                                                        </button>
                                                                    </Link>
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
                                    </motion.div>
                                )}
                            </AnimatePresence>
                            </div>
                            );
                            }