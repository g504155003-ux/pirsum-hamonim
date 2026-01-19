
import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import HeroSection from '@/components/home/HeroSection';
import CategoryTabs from '@/components/home/CategoryTabs';
import BusinessCard from '@/components/BusinessCard';
import BusinessCarouselSection from '@/components/home/BusinessCarouselSection';
import { Loader2, ArrowLeft } from 'lucide-react';
import { differenceInDays, addDays } from 'date-fns';

export default function HomePage() {
    const [businesses, setBusinesses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [allCategories, setAllCategories] = useState([]);
    const [recommendationCounts, setRecommendationCounts] = useState({});

    // Handle URL Params for Search
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const q = params.get('q');
        if (q) {
            setSearchTerm(q);
            // Optionally clear URL param to clean up
            // window.history.replaceState({}, '', window.location.pathname);
            // But keeping it allows sharing links
        }
    }, [window.location.search]);

    // Fetch Data
    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                // Fetch active businesses and approved recommendations
                const [activeBusinesses, allRecommendations] = await Promise.all([
                    base44.entities.Business.filter({ is_active: true }).catch(() => []),
                    base44.entities.Recommendation.filter({ admin_approved: true, business_owner_approved: true }).catch(() => [])
                ]);
                
                const safeActiveBusinesses = (Array.isArray(activeBusinesses) ? activeBusinesses : [])
                    .filter(b => b && typeof b === 'object');
                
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
                (Array.isArray(allRecommendations) ? allRecommendations : []).forEach(rec => {
                    if (rec && rec.business_id) {
                        counts[rec.business_id] = (counts[rec.business_id] || 0) + 1;
                    }
                });
                setRecommendationCounts(counts);
                setBusinesses(validBusinesses);

                // Extract Categories
                const businessCategories = new Set();
                validBusinesses.forEach(business => {
                    if (business && Array.isArray(business.categories)) {
                        business.categories.forEach(c => {
                            if (typeof c === 'string' && c.trim()) businessCategories.add(c.trim());
                        });
                    }
                });
                setAllCategories(Array.from(businessCategories).sort());

            } catch (error) {
                console.error("Failed to fetch data:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, []);

    // Filter Logic
    const { isFiltering, filteredBusinesses } = useMemo(() => {
        const hasSearch = searchTerm && searchTerm.trim() !== '';
        const hasCategoryFilter = selectedCategories.length > 0;
        const isFiltering = hasSearch || hasCategoryFilter;

        let filtered = [...businesses];

        if (hasSearch) {
            const term = searchTerm.trim().toLowerCase();
            filtered = filtered.filter(business => {
                if (!business) return false;
                const name = (business.name || '').toLowerCase();
                const desc = (business.description || '').toLowerCase();
                const cats = (business.categories || []).join(' ').toLowerCase();
                return name.includes(term) || desc.includes(term) || cats.includes(term);
            });
        }

        if (hasCategoryFilter) {
             filtered = filtered.filter(business => {
                 return business.categories?.some(cat => selectedCategories.includes(cat));
             });
        }
        
        filtered.sort((a, b) => (b.total_recipients_sent || 0) - (a.total_recipients_sent || 0));

        return { isFiltering, filteredBusinesses: filtered };

    }, [businesses, searchTerm, selectedCategories]);

    const handleCategoryToggle = (category) => {
        // If clicking a category in the grid, we toggle it (add/remove)
        // If we are in "Discovery Mode" (no filters), clicking a category should probably filter by it.
        setSelectedCategories(prev => 
            prev.includes(category) 
                ? prev.filter(c => c !== category) 
                : [...prev, category]
        );
        
        // Scroll to results if we just added a filter
        if (!selectedCategories.includes(category)) {
             setTimeout(() => {
                 document.getElementById('results-section')?.scrollIntoView({ behavior: 'smooth' });
             }, 100);
        }
    };

    // Group businesses for Discovery Mode
    const categorizedSections = useMemo(() => {
        if (isFiltering) return [];

        const sections = [];
        
        // 1. Recommended / Promoted (Top 10)
        // Just take the top sorted businesses
        const topBusinesses = [...businesses].sort((a, b) => (b.total_recipients_sent || 0) - (a.total_recipients_sent || 0)).slice(0, 8);
        if (topBusinesses.length > 0) {
            sections.push({
                id: 'recommended',
                title: 'עסקים מומלצים',
                businesses: topBusinesses,
                onViewAll: null // Or navigate to a filter
            });
        }

        // 2. Newest Businesses
        const newBusinesses = [...businesses].sort((a, b) => new Date(b.created_date) - new Date(a.created_date)).slice(0, 8);
        if (newBusinesses.length > 0) {
             sections.push({
                id: 'new',
                title: 'חדש באתר',
                businesses: newBusinesses,
                onViewAll: null
            });
        }

        // 3. By Category
        allCategories.forEach(category => {
            const inCategory = businesses.filter(b => b.categories?.includes(category));
            if (inCategory.length >= 3) { // Only show categories with enough items
                sections.push({
                    id: category,
                    title: category,
                    businesses: inCategory,
                    onViewAll: () => handleCategoryToggle(category)
                });
            }
        });

        // Filter out duplicate sections if needed? 
        // Actually it's fine if "Plumber" appears in "Recommended" and "Plumbing".
        
        return sections;
    }, [businesses, allCategories, isFiltering]);

    return (
        <div className="min-h-screen bg-[#F8F9FA]">
            <HeroSection onSearch={setSearchTerm} />
            
            <CategoryTabs 
                categories={allCategories} 
                selectedCategory={selectedCategories[0] || null} 
                onSelect={(category) => {
                    if (!category) {
                        setSelectedCategories([]);
                        setSearchTerm('');
                    } else {
                        setSelectedCategories([category]);
                        // Scroll slightly down to content
                        setTimeout(() => {
                            const resultsEl = document.getElementById('results-section');
                            if (resultsEl) {
                                const yOffset = -180; // Offset for sticky header + tabs
                                const y = resultsEl.getBoundingClientRect().top + window.pageYOffset + yOffset;
                                window.scrollTo({top: y, behavior: 'smooth'});
                            }
                        }, 100);
                    }
                }} 
            />

            <main className="container mx-auto px-4 py-12" id="results-section">
                
                {isLoading ? (
                    <div className="flex justify-center items-center py-20">
                        <Loader2 className="w-10 h-10 animate-spin text-slate-300" />
                    </div>
                ) : (
                    <>
                        {isFiltering ? (
                            /* Filtered Grid View */
                            <div>
                                <div className="flex justify-between items-center mb-8">
                                    <h2 className="text-2xl md:text-3xl font-black text-slate-900">
                                        {searchTerm ? 'תוצאות חיפוש' : 'עסקים נבחרים'}
                                    </h2>
                                    <button 
                                        onClick={() => {
                                            setSearchTerm('');
                                            setSelectedCategories([]);
                                            // clear url param if exists
                                            const url = new URL(window.location.href);
                                            url.searchParams.delete('q');
                                            window.history.pushState({}, '', url.toString());
                                        }} 
                                        className="text-teal-600 font-bold hover:underline flex items-center gap-2"
                                    >
                                        נקה סינון
                                    </button>
                                </div>
                                {filteredBusinesses.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8">
                                        {filteredBusinesses.map(business => (
                                            <BusinessCard 
                                                key={business.id} 
                                                business={business} 
                                                recommendationCount={recommendationCounts[business.id] || 0}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-20 bg-white rounded-3xl border border-slate-100 shadow-sm">
                                        <div className="text-6xl mb-4">🔍</div>
                                        <h3 className="text-xl font-bold text-slate-900 mb-2">לא נמצאו עסקים</h3>
                                        <p className="text-slate-500 max-w-md mx-auto">
                                            לא מצאנו עסקים התואמים את הסינון שלך. נסה לחפש משהו אחר או להסיר סינונים.
                                        </p>
                                        <button 
                                            onClick={() => {
                                                setSearchTerm('');
                                                setSelectedCategories([]);
                                                const url = new URL(window.location.href);
                                                url.searchParams.delete('q');
                                                window.history.pushState({}, '', url.toString());
                                            }}
                                            className="mt-6 text-teal-600 font-bold hover:underline"
                                        >
                                            הצג את כל העסקים
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            /* Discovery Carousel View */
                            <div className="space-y-8">
                                {categorizedSections.length > 0 ? (
                                    categorizedSections.map(section => (
                                        <BusinessCarouselSection
                                            key={section.id}
                                            title={section.title}
                                            businesses={section.businesses}
                                            recommendationCounts={recommendationCounts}
                                            onViewAll={section.onViewAll}
                                        />
                                    ))
                                ) : (
                                    <div className="text-center py-20">
                                        <h3 className="text-xl font-bold text-slate-900 mb-2">אין עסקים להצגה כרגע</h3>
                                        <p className="text-slate-500">העסקים הראשונים יופיעו כאן בקרוב</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}
