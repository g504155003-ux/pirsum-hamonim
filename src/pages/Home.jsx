import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import HeroSection from '@/components/home/HeroSection';
import BusinessCard from '@/components/BusinessCard';
import BusinessCarouselSection from '@/components/home/BusinessCarouselSection';
import StatsSection from '@/components/home/StatsSection';
import RecentReviews from '@/components/home/RecentReviews';
import WhyJoinSection from '@/components/home/WhyJoinSection';
import HomePreloader from '@/components/layout/HomePreloader';
import HomeFilters from '@/components/home/HomeFilters';
import { Loader2, X } from 'lucide-react';
import { differenceInDays, addDays } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from '@/components/ui/button';

export default function HomePage() {
     const navigate = useNavigate();
     const urlParams = new URLSearchParams(window.location.search);
     const categoryFromUrl = urlParams.get('category');
     const [selectedCategories, setSelectedCategories] = useState(categoryFromUrl ? [categoryFromUrl] : []);
     const [selectedCity, setSelectedCity] = useState('all');
     const [onlyWithRecommendations, setOnlyWithRecommendations] = useState(false);
     const [visibleCount, setVisibleCount] = useState(10);
     const [showFilters, setShowFilters] = useState(false);
     const loader = useRef(null);

    // Fetch Data with React Query
    const { data: activeBusinesses = [], isLoading: isBusinessesLoading } = useQuery({
        queryKey: ['activeBusinesses'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }),
        staleTime: 1000 * 60 * 5, // Cache for 5 minutes
    });

    const { data: allRecommendations = [], isLoading: isRecsLoading } = useQuery({
        queryKey: ['approvedRecommendations'],
        queryFn: () => base44.entities.Recommendation.filter({ admin_approved: true, business_owner_approved: true }),
        staleTime: 1000 * 60 * 5, // Cache for 5 minutes
    });

    const isLoading = isBusinessesLoading || isRecsLoading;

    // Process Data
    const { businesses, recommendationCounts, allCategories } = useMemo(() => {
        const safeActiveBusinesses = (Array.isArray(activeBusinesses) ? activeBusinesses : [])
            .filter(b => b && typeof b === 'object');
        
        const safeRecs = Array.isArray(allRecommendations) ? allRecommendations : [];

        // Logic to check if business is currently promoted/active based on subscription
        const isBusinessActiveSubscription = (business) => {
            if (!business.is_active) return false;
            if (!business.current_month_start_date) {
                 // Manual approval without start date
                return (business.total_recipients_sent || 0) > 0;
            }
            const monthStart = new Date(business.current_month_start_date);
            const savedRecipients = business.saved_recipients_for_next_month || 0;
            const extraDays = Math.floor(savedRecipients / 7) * 30;
            const monthEnd = addDays(monthStart, 30 + extraDays);
            return differenceInDays(monthEnd, new Date()) > 0;
        };

        const validBusinesses = safeActiveBusinesses.filter(isBusinessActiveSubscription);
        
        // Recommendation counts
        const counts = {};
        safeRecs.forEach(rec => {
            if (rec && rec.business_id) {
                counts[rec.business_id] = (counts[rec.business_id] || 0) + 1;
            }
        });

        // Extract Categories
        const businessCategories = new Set();
        validBusinesses.forEach(business => {
            if (business && Array.isArray(business.categories)) {
                business.categories.forEach(c => {
                    if (typeof c === 'string' && c.trim()) businessCategories.add(c.trim());
                });
            }
        });

        return {
            businesses: validBusinesses,
            recommendationCounts: counts,
            allCategories: Array.from(businessCategories).sort()
        };
    }, [activeBusinesses, allRecommendations]);

    // Filter Logic for Local Discovery
    const filteredBusinesses = useMemo(() => {
        let result = businesses;

        // Apply category filter
        if (selectedCategories.length > 0 && !selectedCategories.includes('all')) {
            result = result.filter(business => 
                business.categories?.some(cat => selectedCategories.includes(cat))
            );
        }

        // Apply city filter
        if (selectedCity && selectedCity !== 'all') {
            result = result.filter(b => b.locations?.includes(selectedCity) || b.locations?.includes('כל הארץ'));
        }

        // Apply recommendations filter
        const recCounts = {};
        allRecommendations.forEach(rec => {
            recCounts[rec.business_id] = (recCounts[rec.business_id] || 0) + 1;
        });
        if (onlyWithRecommendations) {
            result = result.filter(b => (recCounts[b.id] || 0) > 0);
        }

        return result.sort((a, b) => (b.total_recipients_sent || 0) - (a.total_recipients_sent || 0));
    }, [businesses, selectedCategories, selectedCity, onlyWithRecommendations, allRecommendations]);

    // Reset visible count when filters change
    useEffect(() => {
        setVisibleCount(10);
    }, [selectedCategories, selectedCity, onlyWithRecommendations]);

    const handleObserver = useCallback((entries) => {
        const target = entries[0];
        if (target.isIntersecting) {
            setVisibleCount((prev) => prev + 10);
        }
    }, []);

    useEffect(() => {
        const option = {
            root: null,
            rootMargin: "20px",
            threshold: 0
        };
        const observer = new IntersectionObserver(handleObserver, option);
        if (loader.current) observer.observe(loader.current);
        
        return () => {
            if (loader.current) observer.unobserve(loader.current);
        }
    }, [handleObserver, selectedCategories, filteredBusinesses]);

    // Handle URL Params for Search - Redirect to Search Page if q exists
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const q = params.get('q');
        if (q) {
            navigate(`${createPageUrl("Search")}?q=${encodeURIComponent(q)}`, { replace: true });
        }
    }, [window.location.search, navigate]);



    const handleFilterChange = (filters) => {
        setSelectedCategories(filters.categories);
        setSelectedCity(filters.city);
        setOnlyWithRecommendations(filters.onlyWithRecommendations);
        setShowFilters(false);

        setTimeout(() => {
            document.getElementById('results-section')?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
    };

    const clearFilters = () => {
        setSelectedCategories([]);
        setSelectedCity('all');
        setOnlyWithRecommendations(false);
    };

    const hasActiveFilters = selectedCategories.length > 0 || selectedCity !== 'all' || onlyWithRecommendations;

    // Group businesses for Discovery Mode (when no filter is active)
    const categorizedSections = useMemo(() => {
        if (selectedCategories.length > 0) return [];

        const sections = [];
        
        // 1. Recommended / Promoted (Top 8)
        const topBusinesses = [...businesses]
            .sort((a, b) => (b.total_recipients_sent || 0) - (a.total_recipients_sent || 0))
            .slice(0, 8);
            
        if (topBusinesses.length > 0) {
            sections.push({
                id: 'recommended',
                title: 'עסקים מומלצים',
                businesses: topBusinesses,
                onViewAll: null 
            });
        }

        // 2. Newest Businesses
        const newBusinesses = [...businesses]
            .sort((a, b) => new Date(b.created_date) - new Date(a.created_date))
            .slice(0, 8);
            
        if (newBusinesses.length > 0) {
             sections.push({
                id: 'new',
                title: 'חדש באתר',
                businesses: newBusinesses,
                onViewAll: null
            });
        }

        // 3. By Category - Pick top 2 most populated categories
        const categoriesWithCounts = allCategories
            .map(cat => ({
                name: cat,
                businesses: businesses.filter(b => b.categories?.includes(cat))
            }))
            .sort((a, b) => b.businesses.length - a.businesses.length);

        let addedCount = 0;
        for (const { name, businesses: categoryBusinesses } of categoriesWithCounts) {
            if (addedCount >= 2) break; // Limit to 2 additional categories (total 4 sections)
            
            if (categoryBusinesses.length >= 3) {
                sections.push({
                    id: name,
                    title: name,
                    businesses: categoryBusinesses,
                    onViewAll: () => handleCategoryToggle(name)
                });
                addedCount++;
            }
        }

        return sections;
    }, [businesses, allCategories, selectedCategories]);

    return (
        <div className="min-h-screen bg-[#F8F9FA]">
            <HomePreloader />
            <HeroSection />

            <HomeFilters 
                allCategories={allCategories}
                selectedCategories={selectedCategories}
                selectedCity={selectedCity}
                onlyWithRecommendations={onlyWithRecommendations}
                onFilterChange={handleFilterChange}
            />

            <main className="w-full bg-[#F8F9FA]" id="results-section">
                
                {isLoading ? (
                    // Loading without indicator as requested
                    <div className="min-h-[50vh]"></div>
                ) : (
                    <>
                        {selectedCategories.length > 0 ? (
                            /* Filtered Grid View (Discovery) */
                            <div className="container mx-auto px-4 py-8 md:py-12">
                                <div className="flex justify-between items-center mb-8">
                                        <div>
                                            <h2 className="text-2xl md:text-3xl font-black text-slate-900 mb-3">
                                                כל העסקים
                                            </h2>
                                            {hasActiveFilters && (
                                                <div className="flex flex-wrap gap-2 items-center">
                                                    <span className="text-sm text-slate-500">מסננים פעילים:</span>
                                                    {selectedCategories.length > 0 && (
                                                        <div className="bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 border border-teal-100">
                                                            {selectedCategories.join(', ')}
                                                            <button onClick={() => setSelectedCategories([])} className="hover:text-teal-900"><X className="w-3 h-3" /></button>
                                                        </div>
                                                    )}
                                                    {selectedCity !== 'all' && (
                                                        <div className="bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 border border-teal-100">
                                                            {selectedCity}
                                                            <button onClick={() => setSelectedCity('all')} className="hover:text-teal-900"><X className="w-3 h-3" /></button>
                                                        </div>
                                                    )}
                                                    {onlyWithRecommendations && (
                                                        <div className="bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 border border-teal-100">
                                                            עם המלצות
                                                            <button onClick={() => setOnlyWithRecommendations(false)} className="hover:text-teal-900"><X className="w-3 h-3" /></button>
                                                        </div>
                                                    )}
                                                    <Button onClick={clearFilters} variant="link" className="text-red-500 text-sm p-0 h-auto">
                                                        נקה הכל
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                {filteredBusinesses.length > 0 ? (
                                    <>
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8">
                                            {filteredBusinesses.slice(0, visibleCount).map(business => (
                                               <BusinessCard 
                                                   key={business.id} 
                                                   business={business} 
                                                   recommendationCount={recommendationCounts[business.id] || 0}
                                                   onCategoryClick={(category) => {
                                                       setSelectedCategories([category]);
                                                       
                                                       // Update URL
                                                       const newUrl = new URL(window.location.href);
                                                       newUrl.searchParams.set('category', category);
                                                       window.history.replaceState({}, '', newUrl.toString());
                                                       
                                                       setTimeout(() => {
                                                           document.getElementById('results-section')?.scrollIntoView({ behavior: 'smooth' });
                                                       }, 100);
                                                   }}
                                               />
                                            ))}
                                        </div>
                                        {filteredBusinesses.length > visibleCount && (
                                            <div ref={loader} className="flex justify-center mt-12 py-4">
                                                <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <div className="text-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm">
                                        <div className="text-6xl mb-4">🔍</div>
                                        <h3 className="text-2xl font-bold text-slate-900 mb-2 tracking-tight">
                                    לא נמצאו עסקים
                                    <span className="text-teal-600">.</span>
                                </h3>
                                        <p className="text-slate-500 max-w-md mx-auto">
                                            נסה לבחור קטגוריה אחרת.
                                        </p>
                                        <button 
                                            onClick={() => setSelectedCategories([])}
                                            className="mt-6 text-teal-600 font-bold hover:underline"
                                        >
                                            הצג את כל העסקים
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            /* Full Landing Page Experience */
                            <div className="flex flex-col gap-16 pb-16">
                                <div className="container mx-auto px-4 pt-8 md:pt-12 space-y-16">
                                    {/* Carousel Sections */}
                                    <div className="space-y-12">
                                        {categorizedSections.length > 0 ? (
                                            categorizedSections.map(section => (
                                               <BusinessCarouselSection
                                                   key={section.id}
                                                   title={section.title}
                                                   businesses={section.businesses}
                                                   recommendationCounts={recommendationCounts}
                                                   onViewAll={section.onViewAll}
                                                   onCategoryClick={(category) => {
                                                       setSelectedCategories([category]);
                                                       
                                                       // Update URL
                                                       const newUrl = new URL(window.location.href);
                                                       newUrl.searchParams.set('category', category);
                                                       window.history.replaceState({}, '', newUrl.toString());
                                                       
                                                       setTimeout(() => {
                                                           document.getElementById('results-section')?.scrollIntoView({ behavior: 'smooth' });
                                                       }, 100);
                                                   }}
                                               />
                                            ))
                                        ) : (
                                            <div className="text-center py-20">
                                                <h3 className="text-2xl font-bold text-slate-900 mb-2 tracking-tight">
                                                    אין עסקים להצגה כרגע
                                                    <span className="text-teal-600">.</span>
                                                </h3>
                                                <p className="text-slate-500">העסקים הראשונים יופיעו כאן בקרוב</p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Why Join CTA - Full Width */}
                                <WhyJoinSection />

                                {/* Recent Reviews */}
                                <div className="container mx-auto px-4">
                                    <RecentReviews reviews={allRecommendations} />
                                </div>

                                {/* Stats Section Moved Here */}
                                <div className="container mx-auto px-4">
                                    <StatsSection 
                                        businessCount={businesses.length} 
                                        reviewCount={allRecommendations.length} 
                                        categoryCount={allCategories.length}
                                    />
                                </div>
                                </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}