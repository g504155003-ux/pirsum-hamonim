import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import HeroSection from '@/components/home/HeroSection';
import CategoryGrid from '@/components/home/CategoryGrid';
import BusinessCard from '@/components/BusinessCard';
import { Loader2, ArrowLeft } from 'lucide-react';
import { differenceInDays, addDays } from 'date-fns';

export default function HomePage() {
    const [businesses, setBusinesses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [allCategories, setAllCategories] = useState([]);
    const [recommendationCounts, setRecommendationCounts] = useState({});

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
                    // Example logic from original code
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
    const filteredBusinesses = useMemo(() => {
        let filtered = [...businesses];

        // Search Term Filter
        if (searchTerm && searchTerm.trim() !== '') {
            const term = searchTerm.trim().toLowerCase();
            filtered = filtered.filter(business => {
                if (!business) return false;
                const name = (business.name || '').toLowerCase();
                const desc = (business.description || '').toLowerCase();
                const cats = (business.categories || []).join(' ').toLowerCase();
                return name.includes(term) || desc.includes(term) || cats.includes(term);
            });
        }

        // Category Filter
        if (selectedCategories.length > 0) {
             filtered = filtered.filter(business => {
                 return business.categories?.some(cat => selectedCategories.includes(cat));
             });
        }
        
        // Sort by promoted first (total_recipients_sent is a proxy for activity/promotion in this app logic)
        return filtered.sort((a, b) => (b.total_recipients_sent || 0) - (a.total_recipients_sent || 0));

    }, [businesses, searchTerm, selectedCategories]);

    const handleCategoryToggle = (category) => {
        setSelectedCategories(prev => 
            prev.includes(category) 
                ? prev.filter(c => c !== category) 
                : [...prev, category] // For multi-select, or use [category] for single select. Spec says "Grid", implied filtering. Let's do multi.
        );
    };

    return (
        <div className="min-h-screen bg-[#F8F9FA]">
            <HeroSection onSearch={setSearchTerm} />
            
            <CategoryGrid 
                categories={allCategories} 
                selectedCategories={selectedCategories} 
                onCategoryClick={handleCategoryToggle} 
            />

            <main className="container mx-auto px-4 py-12">
                <div className="flex justify-between items-center mb-8">
                     <h2 className="text-2xl md:text-3xl font-black text-slate-900">
                        {searchTerm ? 'תוצאות חיפוש' : 'עסקים מומלצים'}
                     </h2>
                     {searchTerm && (
                         <button 
                            onClick={() => setSearchTerm('')} 
                            className="text-teal-600 font-bold hover:underline flex items-center gap-2"
                         >
                            נקה חיפוש
                         </button>
                     )}
                </div>

                {isLoading ? (
                    <div className="flex justify-center items-center py-20">
                        <Loader2 className="w-10 h-10 animate-spin text-slate-300" />
                    </div>
                ) : (
                    <>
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
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}