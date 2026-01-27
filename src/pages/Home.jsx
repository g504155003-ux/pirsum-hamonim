import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import HeroSection from '@/components/home/HeroSection';
import BusinessCard from '@/components/BusinessCard';
import StatsSection from '@/components/home/StatsSection';
import RecentReviews from '@/components/home/RecentReviews';
import WhyJoinSection from '@/components/home/WhyJoinSection';
import { Loader2, Search, MapPin, LayoutGrid } from 'lucide-react';
import { differenceInDays, addDays } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export default function HomePage() {
    const navigate = useNavigate();
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [selectedCity, setSelectedCity] = useState("all");
    const [visibleCount, setVisibleCount] = useState(10);
    const loader = useRef(null);

    // Filter Dropdown States
    const [openCategory, setOpenCategory] = useState(false);
    const [openCity, setOpenCity] = useState(false);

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
    const { businesses, recommendationCounts, allCategories, allCities } = useMemo(() => {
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

        // Extract Categories & Cities
        const businessCategories = new Set();
        const businessCities = new Set();
        
        validBusinesses.forEach(business => {
            if (business && Array.isArray(business.categories)) {
                business.categories.forEach(c => {
                    if (typeof c === 'string' && c.trim()) businessCategories.add(c.trim());
                });
            }
            if (business && Array.isArray(business.locations)) {
                business.locations.forEach(l => {
                    // Assuming locations are cities. If "regions" are mixed, we might filter them out if needed, but for now we take all.
                    if (typeof l === 'string' && l.trim()) businessCities.add(l.trim());
                });
            }
        });

        return {
            businesses: validBusinesses,
            recommendationCounts: counts,
            allCategories: Array.from(businessCategories).sort(),
            allCities: Array.from(businessCities).sort()
        };
    }, [activeBusinesses, allRecommendations]);

    // Filter Logic
    const filteredBusinesses = useMemo(() => {
        let filtered = businesses;
        
        // Category Filter
        if (selectedCategories.length > 0 && !selectedCategories.includes('all')) {
            filtered = filtered.filter(business => 
                business.categories?.some(cat => selectedCategories.includes(cat))
            );
        }

        // City Filter
        if (selectedCity && selectedCity !== "all") {
             filtered = filtered.filter(business => 
                business.locations?.includes(selectedCity)
            );
        }

        // Sort by recipients (popularity)
        return [...filtered].sort((a, b) => (b.total_recipients_sent || 0) - (a.total_recipients_sent || 0));
    }, [businesses, selectedCategories, selectedCity]);

    // Reset visible count when filter changes
    useEffect(() => {
        setVisibleCount(10);
    }, [selectedCategories, selectedCity]);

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
    }, [handleObserver, selectedCategories, selectedCity, filteredBusinesses]);

    // Handle URL Params for Search - Redirect to Search Page if q exists
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const q = params.get('q');
        if (q) {
            navigate(`${createPageUrl("Search")}?q=${encodeURIComponent(q)}`, { replace: true });
        }
        // Also handle 'category' param from MegaMenu
        const cat = params.get('category'); // Or if it comes as 'q' from MegaMenu logic
        // Current MegaMenu sends `q=category`. So it redirects to search. 
        // If we want home page filtering via URL, we might need to adjust MegaMenu or here.
        // But for now, user requested changes in view, I'll stick to that.
    }, [window.location.search, navigate]);


    return (
        <div className="min-h-screen bg-[#F8F9FA]">
            <HeroSection />
            
            {/* New Filter Section - Replaces CategoryTabs */}
            <div className="sticky top-16 md:top-20 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200 shadow-sm py-4">
                <div className="container mx-auto px-4">
                    <div className="flex flex-col md:flex-row gap-4 items-center justify-center max-w-4xl mx-auto">
                        
                        {/* Category Dropdown */}
                        <Popover open={openCategory} onOpenChange={setOpenCategory}>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={openCategory}
                                    className="w-full md:w-[250px] justify-between rounded-xl h-12 text-base border-slate-300 bg-white"
                                >
                                    <div className="flex items-center gap-2 truncate">
                                        <LayoutGrid className="h-4 w-4 shrink-0 opacity-50" />
                                        {selectedCategories.length > 0 && !selectedCategories.includes('all')
                                            ? selectedCategories.join(", ")
                                            : "כל הקטגוריות"}
                                    </div>
                                    <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[300px] p-0">
                                <Command>
                                    <CommandInput placeholder="חפש קטגוריה..." />
                                    <CommandList>
                                        <CommandEmpty>לא נמצאה קטגוריה.</CommandEmpty>
                                        <CommandGroup>
                                            <CommandItem
                                                value="all"
                                                onSelect={() => {
                                                    setSelectedCategories([]);
                                                    setOpenCategory(false);
                                                }}
                                            >
                                                <Check
                                                    className={cn(
                                                        "mr-2 h-4 w-4",
                                                        selectedCategories.length === 0 ? "opacity-100" : "opacity-0"
                                                    )}
                                                />
                                                כל הקטגוריות
                                            </CommandItem>
                                            {allCategories.map((category) => (
                                                <CommandItem
                                                    key={category}
                                                    value={category}
                                                    onSelect={(currentValue) => {
                                                        setSelectedCategories([currentValue]);
                                                        setOpenCategory(false);
                                                    }}
                                                >
                                                    <Check
                                                        className={cn(
                                                            "mr-2 h-4 w-4",
                                                            selectedCategories.includes(category) ? "opacity-100" : "opacity-0"
                                                        )}
                                                    />
                                                    {category}
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>

                        {/* City Dropdown */}
                        <Popover open={openCity} onOpenChange={setOpenCity}>
                            <PopoverTrigger asChild>
                                <Button
                                    variant="outline"
                                    role="combobox"
                                    aria-expanded={openCity}
                                    className="w-full md:w-[250px] justify-between rounded-xl h-12 text-base border-slate-300 bg-white"
                                >
                                    <div className="flex items-center gap-2 truncate">
                                        <MapPin className="h-4 w-4 shrink-0 opacity-50" />
                                        {selectedCity && selectedCity !== "all"
                                            ? selectedCity
                                            : "כל הערים"}
                                    </div>
                                    <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[300px] p-0">
                                <Command>
                                    <CommandInput placeholder="חפש עיר..." />
                                    <CommandList>
                                        <CommandEmpty>לא נמצאה עיר.</CommandEmpty>
                                        <CommandGroup>
                                            <CommandItem
                                                value="all"
                                                onSelect={() => {
                                                    setSelectedCity("all");
                                                    setOpenCity(false);
                                                }}
                                            >
                                                <Check
                                                    className={cn(
                                                        "mr-2 h-4 w-4",
                                                        selectedCity === "all" ? "opacity-100" : "opacity-0"
                                                    )}
                                                />
                                                כל הערים
                                            </CommandItem>
                                            {allCities.map((city) => (
                                                <CommandItem
                                                    key={city}
                                                    value={city}
                                                    onSelect={(currentValue) => {
                                                        setSelectedCity(currentValue === selectedCity ? "all" : currentValue);
                                                        setOpenCity(false);
                                                    }}
                                                >
                                                    <Check
                                                        className={cn(
                                                            "mr-2 h-4 w-4",
                                                            selectedCity === city ? "opacity-100" : "opacity-0"
                                                        )}
                                                    />
                                                    {city}
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>

                        {/* Reset Button */}
                        {(selectedCategories.length > 0 || selectedCity !== "all") && (
                            <Button 
                                variant="ghost" 
                                onClick={() => {
                                    setSelectedCategories([]);
                                    setSelectedCity("all");
                                }}
                                className="text-red-500 hover:bg-red-50 hover:text-red-600 rounded-xl"
                            >
                                נקה סינון
                            </Button>
                        )}
                    </div>
                </div>
            </div>

            <main className="w-full bg-[#F8F9FA]" id="results-section">
                
                {isLoading ? (
                    <div className="flex justify-center items-center py-20">
                        <Loader2 className="w-10 h-10 animate-spin text-slate-300" />
                    </div>
                ) : (
                    <div className="container mx-auto px-4 py-8 md:py-12">
                        <div className="flex justify-between items-center mb-8">
                            <h2 className="text-2xl md:text-3xl font-black text-slate-900">
                                {selectedCategories.length > 0 ? `תוצאות ב${selectedCategories.join(', ')}` : 'כל העסקים'}
                                {selectedCity !== "all" && ` ב${selectedCity}`}
                            </h2>
                            <span className="text-slate-500 font-medium">
                                {filteredBusinesses.length} עסקים
                            </span>
                        </div>
                        
                        {filteredBusinesses.length > 0 ? (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8">
                                    {filteredBusinesses.slice(0, visibleCount).map(business => (
                                        <BusinessCard 
                                            key={business.id} 
                                            business={business} 
                                            recommendationCount={recommendationCounts[business.id] || 0}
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
                                    נסה לשנות את הסינון או לחפש קטגוריה אחרת.
                                </p>
                                <button 
                                    onClick={() => {
                                        setSelectedCategories([]);
                                        setSelectedCity("all");
                                    }}
                                    className="mt-6 text-teal-600 font-bold hover:underline"
                                >
                                    נקה את כל הסינונים
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
}