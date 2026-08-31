import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import HeroSection from '@/components/home/HeroSection';
import CategoryTabs from '@/components/home/CategoryTabs';
import BusinessCard from '@/components/BusinessCard';
import StatsSection from '@/components/home/StatsSection';
import RecentReviews from '@/components/home/RecentReviews';
import WhyJoinSection from '@/components/home/WhyJoinSection';
import CategoryCityLinks from '@/components/home/CategoryCityLinks';
import AiRecommendations from '@/components/home/AiRecommendations';
import DoubleFeaturedBanners from '@/components/home/DoubleFeaturedBanners';
import CategorySidebar from '@/components/home/CategorySidebar';
import MobileCategoryRail from '@/components/home/MobileCategoryRail';
import HomePreloader from '@/components/layout/HomePreloader';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { differenceInDays } from 'date-fns';
import { isBusinessSubscriptionActive } from '@/lib/businessSubscriptionUtils';
import { getActivePromotionPointsCount, sortBusinessesImagesFirst } from '@/lib/promotionUtils';
import { computeBusinessDistances, requestUserLocation } from '@/lib/businessDistance';
import { useNavigate, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { useOnboarding } from "@/components/onboarding/OnboardingContext";

export default function HomePage() {
    const { startTour } = useOnboarding();

    useEffect(() => {
        const timer = setTimeout(() => {
            startTour('welcome-tour', [
                {
                    target: null, // Center screen, no scroll
                    title: 'ברוכים הבאים לפרסום המונים! 👋',
                    content: 'הפלטפורמה המובילה לעסקים חרדיים. בואו נעשה סיור קצר כדי שתכירו את האפשרויות.'
                },
                {
                    target: '#tour-search-desktop',
                    title: 'חיפוש חכם 🔍',
                    content: 'כאן תוכלו לחפש עסקים, שירותים ומוצרים בקלות.'
                },
                {
                    target: '#tour-nav-desktop',
                    title: 'תפריט ראשי 📂',
                    content: 'דפדפו בין הקטגוריות והאפשרויות השונות באתר.'
                },
                {
                    target: '#tour-categories-bar',
                    title: 'סינון מהיר ⚡',
                    content: 'סננו תוצאות לפי קטגוריות מובילות בלחיצה אחת.'
                },
                {
                    target: '#tour-add-business, #tour-add-business-guest',
                    title: 'הצטרפו אלינו! 🚀',
                    content: 'בעלי עסק? פרסמו אותו כאן והגיעו לקהל יעד איכותי.'
                }
            ]);
        }, 2000);
        return () => clearTimeout(timer);
    }, []);

    const navigate = useNavigate();
    const location = useLocation();
    const urlParams = new URLSearchParams(location.search);
    const categoryFromUrl = urlParams.get('category');
    const [user, setUser] = useState(null);
    const [selectedCategories, setSelectedCategories] = useState(categoryFromUrl ? [categoryFromUrl] : []);
    const [categorySidebarOpen, setCategorySidebarOpen] = useState(true);
    const [mobileRailCollapsed, setMobileRailCollapsed] = useState(false);
    const mobileRailOpen = categorySidebarOpen && !mobileRailCollapsed;

    // זיהוי מצב מחשב (lg+ = 1024px) — משפיע רק על כמות הטעינה בגלילה
    const isDesktop = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;
    // 9 כשעמודת הקטגוריות פתוחה במחשב (3×3), אחרת 8 (2×4 או מובייל/טאבלט)
    const getLoadCount = useCallback(() => (isDesktop() && categorySidebarOpen ? 9 : 8), [categorySidebarOpen]);

    useEffect(() => {
        setMobileRailCollapsed(false);
    }, [categorySidebarOpen]);

    useEffect(() => {
        base44.auth.me().then(setUser).catch(() => setUser(null));
    }, []);

    // Sync state with URL changes
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const cat = params.get('category');
        if (cat) {
            setSelectedCategories([cat]);
            
            // Track user preference
            base44.functions.invoke('updateUserPreferences', { category: cat }).catch(console.error);

            // Scroll to results when category is selected
            // Timeout increased to ensure Mobile Menu / Sheet is fully closed and body scroll is unlocked
            setTimeout(() => {
                const resultsEl = document.getElementById('results-section');
                if (resultsEl) {
                    const headerOffset = 120; // Adjusted for sticky header
                    const elementPosition = resultsEl.getBoundingClientRect().top;
                    const offsetPosition = elementPosition + window.scrollY - headerOffset;
                    
                    window.scrollTo({
                        top: offsetPosition,
                        behavior: "smooth"
                    });
                }
            }, 600);
        } else {
            setSelectedCategories([]);
        }
    }, [location.search]);
    const [visibleCount, setVisibleCount] = useState(() => (typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches && categorySidebarOpen ? 9 : 8));
    const loader = useRef(null);

    // SEO for Home Page
    useEffect(() => {
        document.title = "פרסום המונים - הקהילה של העסקים החרדיים | פרסום הדדי";
        
        const description = "פלטפורמת הפרסום השיתופית המובילה למגזר החרדי. בעלי עסקים מפרסמים זה את זה ומקבלים חשיפה רחבה. הצטרפו לקהילה עסקית תומכת וצומחת.";
        
        // Update Meta Description
        let metaDescription = document.querySelector('meta[name="description"]');
        if (!metaDescription) {
            metaDescription = document.createElement('meta');
            metaDescription.name = "description";
            document.head.appendChild(metaDescription);
        }
        metaDescription.content = description;

        // Open Graph
        const setMetaTag = (property, content) => {
            let tag = document.querySelector(`meta[property="${property}"]`);
            if (!tag) {
                tag = document.createElement('meta');
                tag.setAttribute('property', property);
                document.head.appendChild(tag);
            }
            tag.content = content;
        };

        setMetaTag('og:title', "פרסום המונים - מפרסמים ומתפרסמים");
        setMetaTag('og:description', description);
        setMetaTag('og:type', 'website');
        setMetaTag('og:url', window.location.origin);
        setMetaTag('og:image', `${window.location.origin}/og-image.jpg`); // Assuming an OG image exists or will exist

    }, []);

    // Fetch Data with React Query
    const { data: activeBusinesses, isLoading: isBusinessesLoading } = useQuery({
        queryKey: ['activeBusinesses'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }, undefined, 1000),
        staleTime: 1000 * 60 * 5,
        placeholderData: (prev) => prev, // שמור data קודמת בזמן refetch
        retry: 2,
    });

    const { data: allRecommendations = [] } = useQuery({
        queryKey: ['approvedRecommendations'],
        queryFn: () => base44.entities.Recommendation.filter({ admin_approved: true, business_owner_approved: true }),
        staleTime: 1000 * 60 * 10, // Cache for 10 minutes
        placeholderData: [],
    });

    const { data: hideBusinessCountsSettings = [] } = useQuery({
        queryKey: ['hideBusinessCountsSetting'],
        queryFn: () => base44.entities.SystemSetting.filter({ key: 'hide_business_counts' }),
        staleTime: 1000 * 60 * 10,
        placeholderData: [],
    });
    const hideBusinessCounts = hideBusinessCountsSettings?.[0]?.is_enabled === true;

    const { data: superCategoriesData = [] } = useQuery({
        queryKey: ['superCategories'],
        queryFn: () => base44.entities.SuperCategory.list('order', 100),
        staleTime: 1000 * 60 * 10,
        placeholderData: [],
    });

    // הצג loading רק כשאין שום data (טעינה ראשונה ללא cache)
    const isLoading = isBusinessesLoading && !activeBusinesses;

    // Process Data
    const [selectedCities, setSelectedCities] = useState([]);
    const [sortBy, setSortBy] = useState('recommended');
    const [showNewThisWeek, setShowNewThisWeek] = useState(false);
    const [showWithWebsite, setShowWithWebsite] = useState(false);
    const [showOnSale, setShowOnSale] = useState(false);
    const [distanceMap, setDistanceMap] = useState({});
    const [distanceLoading, setDistanceLoading] = useState(false);

    const { businesses, recommendationCounts, mainCategoryMap, superCategoryIcons, allCities, hasNewBusinesses, hasBusinessesOnSale } = useMemo(() => {
        // Guard: if data not yet arrived, return empty (isLoading above will hide results anyway)
        if (!activeBusinesses) {
            return { businesses: [], recommendationCounts: {}, mainCategoryMap: {}, allCities: [], hasNewBusinesses: false, hasBusinessesOnSale: false };
        }
        const safeActiveBusinesses = (Array.isArray(activeBusinesses) ? activeBusinesses : [])
            .filter(b => b && typeof b === 'object');
        
        const safeRecs = Array.isArray(allRecommendations) ? allRecommendations : [];

        const validBusinesses = safeActiveBusinesses.filter(isBusinessSubscriptionActive);
        
        // Recommendation counts
        const counts = {};
        safeRecs.forEach(rec => {
            if (rec && rec.business_id) {
                counts[rec.business_id] = (counts[rec.business_id] || 0) + 1;
            }
        });

        // Extract Categories & Cities
        const businessCities = new Set();
        // mainCategoryMap: built from SuperCategory entities — only categories/sub-categories with active businesses
        const activeSuperNames = new Set();
        const activeSubMap = {};
        validBusinesses.forEach(business => {
            const main = business.main_category?.trim();
            if (!main) return;
            activeSuperNames.add(main);
            const sub = business.sub_category?.trim();
            if (sub) {
                if (!activeSubMap[main]) activeSubMap[main] = new Set();
                activeSubMap[main].add(sub);
            }
        });

        const mainCategoryMap = {};
        const superCategoryIcons = {};
        (superCategoriesData || []).forEach(sc => {
            const name = sc.name.trim();
            if (!activeSuperNames.has(name)) return;
            superCategoryIcons[name] = sc.icon;
            const activeSubs = activeSubMap[name] || new Set();
            mainCategoryMap[name] = (sc.sub_categories || [])
                .filter(sub => activeSubs.has(sub.name.trim()))
                .map(sub => sub.name);
        });

        validBusinesses.forEach(business => {
            if (business.locations && Array.isArray(business.locations)) {
                business.locations.forEach(l => businessCities.add(l));
            }
            if (business.addresses && Array.isArray(business.addresses)) {
                business.addresses.forEach(a => {
                    if (a.city) businessCities.add(a.city);
                });
            }
        });

        // Convert Sets to sorted arrays
        const mainCategoryMapSorted = {};
        Object.keys(mainCategoryMap).forEach(k => {
            mainCategoryMapSorted[k] = Array.from(mainCategoryMap[k]).sort();
        });

        // Check for new businesses (last 7 days)
        const hasNew = validBusinesses.some(b => {
            if (!b.created_date) return false;
            return differenceInDays(new Date(), new Date(b.created_date)) <= 7;
        });

        // Check for businesses with active temporary promo image
        const hasOnSale = validBusinesses.some(b => {
            if (!b.temporary_image_url) return false;
            if (b.temporary_image_expiry_date && new Date(b.temporary_image_expiry_date) < new Date()) return false;
            return true;
        });

        return {
            businesses: validBusinesses,
            recommendationCounts: counts,
            mainCategoryMap: mainCategoryMapSorted,
            superCategoryIcons,
            allCities: Array.from(businessCities).sort(),
            hasNewBusinesses: hasNew,
            hasBusinessesOnSale: hasOnSale
        };
    }, [activeBusinesses, allRecommendations, superCategoriesData]);

    // Filter Logic for Local Discovery
    const filteredBusinesses = useMemo(() => {
        let result = businesses;

        // Filter by Category - check main_category, sub_category, and categories tags
        if (selectedCategories.length > 0 && !selectedCategories.includes('all')) {
            result = result.filter(business => {
                const main = business.main_category?.trim();
                if (main && selectedCategories.includes(main)) return true;
                if (business.sub_category && selectedCategories.includes(business.sub_category.trim())) return true;
                return business.categories?.some(cat => selectedCategories.includes(cat));
            });
        }

        // Filter by City
        if (selectedCities.length > 0) {
            result = result.filter(business => {
                // עסקים "ארצי" תמיד יוצגים
                if (business.locations?.includes('כל הארץ') || business.locations?.includes('ארצי')) return true;
                const hasLocation = business.locations?.some(loc => selectedCities.includes(loc));
                const hasAddress = business.addresses?.some(a => selectedCities.includes(a.city));
                return hasLocation || hasAddress;
            });
        }

        // Filter New This Week
        if (showNewThisWeek) {
            result = result.filter(b => {
                if (!b.created_date) return false;
                return differenceInDays(new Date(), new Date(b.created_date)) <= 7;
            });
        }

        // Filter With Website
        if (showWithWebsite) {
            result = result.filter(b => b.website_url && b.website_url.trim().length > 0);
        }

        // Filter On Sale (has active temporary promo image)
        if (showOnSale) {
            result = result.filter(b => {
                if (!b.temporary_image_url) return false;
                if (b.temporary_image_expiry_date && new Date(b.temporary_image_expiry_date) < new Date()) return false;
                return true;
            });
        }

        // Sort
        switch (sortBy) {
            case 'newest':
                result = [...result].sort((a, b) => new Date(b.created_date) - new Date(a.created_date));
                break;
            case 'name':
                result = [...result].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
                break;
            case 'grouped_categories':
                result = [...result].sort((a, b) => {
                    const catA = a.main_category || (a.categories && a.categories[0]) || '';
                    const catB = b.main_category || (b.categories && b.categories[0]) || '';
                    return catA.localeCompare(catB, 'he');
                });
                break;
            case 'distance':
                result = [...result].sort((a, b) => {
                    const da = distanceMap[a.id];
                    const db = distanceMap[b.id];
                    if (da == null && db == null) return 0;
                    if (da == null) return 1;
                    if (db == null) return -1;
                    return da - db;
                });
                break;
            case 'recommended':
            default: {
                // קידום ידני על ידי מנהל — admin_boost_rank קובע את המיקום האבסולוטי בעמוד הבית.
                // לדוגמה: admin_boost_rank=10 יציב את העסק במקום ה-10 בדיוק, גם אם הוא העסק היחיד שמקודם.
                const isBoosted = (b) => (b.admin_boost_rank || 0) > 0;
                const boostedBusinesses = result.filter(isBoosted)
                    .sort((a, b) => (a.admin_boost_rank || 0) - (b.admin_boost_rank || 0));

                // שאר העסקים — דירוג טבעי כרגיל
                const nonBoosted = result.filter(b => !isBoosted(b));

                // הפרדה בין עסקי פרמיום ששילמו לבין שאר העסקים
                const isPremium = (b) => b.payment_plan === 'premium' && b.payment_status === 'paid';
                const premiumBusinesses = nonBoosted.filter(isPremium);
                const otherBusinesses = nonBoosted.filter(b => !isPremium(b));

                // ערבוב יציב לעסקי פרמיום - הסדר מתחלף כל שעה
                const hourSeed = Math.floor(Date.now() / (1000 * 60 * 60));
                const shuffledPremium = [...premiumBusinesses].sort((a, b) => {
                    const hashA = (a.id || '').split('').reduce((acc, c) => acc + c.charCodeAt(0), hourSeed);
                    const hashB = (b.id || '').split('').reduce((acc, c) => acc + c.charCodeAt(0), hourSeed);
                    return (hashA % 1000) - (hashB % 1000);
                });

                // שאר העסקים מסודרים לפי נקודות קידום פעילות (שליחות/לחיצות ב-30 ימים האחרונים)
                const sortedOthers = [...otherBusinesses].sort((a, b) => 
                    getActivePromotionPointsCount(b) - getActivePromotionPointsCount(a)
                );

                // מערך בסיס — שאר העסקים לפי הסדר הטבעי (פרמיום ואז רגילים)
                // עסקים ללא תמונות מוצבים בתחתית — גם אם צברו נקודות קידום
                const baseList = sortBusinessesImagesFirst([...shuffledPremium, ...sortedOthers]);

                // הזרקה של עסקים מקודמים למיקומים האבסולוטיים שנקבעו
                // אם רנק > אורך המערך, מציבים בסוף.
                const finalList = [...baseList];
                boostedBusinesses.forEach(boosted => {
                    const targetIndex = Math.max(0, (boosted.admin_boost_rank || 1) - 1);
                    const insertAt = Math.min(targetIndex, finalList.length);
                    finalList.splice(insertAt, 0, boosted);
                });

                result = finalList;
                break;
            }
        }

        return result;
    }, [businesses, selectedCategories, selectedCities, sortBy, showNewThisWeek, showWithWebsite, showOnSale, distanceMap]);

    const handleSortByDistance = useCallback(async () => {
        if (distanceLoading) return;
        setDistanceLoading(true);
        try {
            const userCoords = await requestUserLocation();
            const map = await computeBusinessDistances(filteredBusinesses, userCoords);
            setDistanceMap(map);
            setSortBy('distance');
        } catch (err) {
            console.error('distance sort failed', err);
            alert('לא הצלחנו לאתר את מיקומך. אנא אפשר שירותי מיקום ונסה שוב.');
        } finally {
            setDistanceLoading(false);
        }
    }, [filteredBusinesses, distanceLoading]);

    // Reset visible count when category changes
    useEffect(() => {
        setVisibleCount(getLoadCount());
    }, [selectedCategories, getLoadCount]);

    // עדכן visibleCount אם המשתמש פותח/סוגר את עמודת הקטגוריות במחשב — יישור לשורות מלאות
    useEffect(() => {
        setVisibleCount((prev) => {
            const remainder = prev % getLoadCount();
            return remainder === 0 ? prev : prev + (getLoadCount() - remainder);
        });
    }, [getLoadCount]);

    const handleObserver = useCallback((entries) => {
        const target = entries[0];
        if (target.isIntersecting) {
            setVisibleCount((prev) => prev + getLoadCount());
        }
    }, [getLoadCount]);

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

    // SEO: WebSite Schema
    useEffect(() => {
        const schemaData = {
            "@context": "https://schema.org",
            "@type": "WebSite",
            "name": "פרסום המונים",
            "url": window.location.origin,
            "potentialAction": {
                "@type": "SearchAction",
                "target": {
                    "@type": "EntryPoint",
                    "urlTemplate": `${window.location.origin}${createPageUrl("Search")}?q={search_term_string}`
                },
                "query-input": "required name=search_term_string"
            }
        };

        let script = document.querySelector('#website-schema');
        if (!script) {
            script = document.createElement('script');
            script.id = 'website-schema';
            script.type = 'application/ld+json';
            document.head.appendChild(script);
        }
        script.text = JSON.stringify(schemaData);
    }, []);



    const handleSelectCategory = useCallback((categories) => {
        setSelectedCategories(categories);

        // Update URL (only first category for simplicity or clear if multiple/none)
        const newUrl = new URL(window.location.href);
        if (categories.length === 1) {
            newUrl.searchParams.set('category', categories[0]);
        } else {
            newUrl.searchParams.delete('category');
        }
        window.history.replaceState({}, '', newUrl.toString());

        if (categories.length > 0) {
            setTimeout(() => {
                const resultsEl = document.getElementById('results-section');
                if (resultsEl) {
                    const yOffset = -180;
                    const y = resultsEl.getBoundingClientRect().top + window.pageYOffset + yOffset;
                    window.scrollTo({top: y, behavior: 'smooth'});
                }
            }, 100);
        }
    }, []);

    const handleCategoryToggle = (category) => {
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



    return (
        <div className="min-h-screen bg-[#F8F9FA]">
            <HomePreloader />
            <HeroSection />
            <CategoryTabs 
                mainCategoryMap={mainCategoryMap}
                superCategoryIcons={superCategoryIcons}
                cities={allCities}
                selectedCategories={selectedCategories} 
                selectedCities={selectedCities}
                sortBy={sortBy}
                showNewThisWeek={showNewThisWeek}
                onToggleNewThisWeek={() => setShowNewThisWeek(prev => !prev)}
                hasNewBusinesses={hasNewBusinesses}
                showWithWebsite={showWithWebsite}
                onToggleWithWebsite={() => setShowWithWebsite(prev => !prev)}
                showOnSale={showOnSale}
                onToggleOnSale={() => setShowOnSale(prev => !prev)}
                hasBusinessesOnSale={hasBusinessesOnSale}
                onSelectCategory={handleSelectCategory}
                categorySidebarOpen={categorySidebarOpen}
                onToggleCategorySidebar={() => setCategorySidebarOpen(prev => !prev)}
                onSelectCity={setSelectedCities}
                onSortChange={setSortBy}
                onSortByDistance={handleSortByDistance}
                distanceLoading={distanceLoading}
            />

            <main className="w-full bg-[#F8F9FA]" id="results-section">
                
                {/* AI Recommendations Section - Show only when no filters are active (on main view) */}
                {selectedCategories.length === 0 && selectedCities.length === 0 && (
                    <div className="mb-12">
                        <AiRecommendations />
                    </div>
                )}
                
                {isLoading ? (
                    // Loading without indicator as requested
                    <div className="min-h-[50vh]"></div>
                ) : (
                    <>
                        <div className="container mx-auto px-4 py-8 md:py-12">
                            <div className="flex justify-between items-center mb-8">
                                <h2 className="text-2xl md:text-3xl font-black text-slate-900">
                                    {selectedCategories.length > 0 && !selectedCategories.includes('all')
                                        ? `עסקים נבחרים ב${selectedCategories.join(', ')}`
                                        : 'כל העסקים'}
                                </h2>
                                {(selectedCategories.length > 0 || selectedCities.length > 0) && (
                                    <button 
                                        onClick={() => {
                                            setSelectedCategories([]);
                                            setSelectedCities([]);
                                        }}
                                        className="text-teal-600 font-bold hover:underline flex items-center gap-2"
                                    >
                                        הצג הכל
                                    </button>
                                )}
                            </div>

                            <div className={cn("lg:flex lg:gap-6", mobileRailOpen && "flex gap-3")}>
                                {/* מחשב: עמודה דביקה מימין (RTL) */}
                                {categorySidebarOpen && (
                                    <aside className="hidden lg:block w-60 shrink-0">
                                        <div className="sticky top-40">
                                            <CategorySidebar
                                                mainCategoryMap={mainCategoryMap || {}}
                                                iconMap={superCategoryIcons || {}}
                                                selectedValues={selectedCategories}
                                                onChange={handleSelectCategory}
                                            />
                                        </div>
                                    </aside>
                                )}
                                {/* מובייל/טאבלט: פס קטגוריות דביק מימין עם קריסה אוטומטית ללשונית */}
                                {categorySidebarOpen && (
                                    <MobileCategoryRail
                                        mainCategoryMap={mainCategoryMap || {}}
                                        iconMap={superCategoryIcons || {}}
                                        selectedValues={selectedCategories}
                                        onChange={handleSelectCategory}
                                        collapsed={mobileRailCollapsed}
                                        onCollapsedChange={setMobileRailCollapsed}
                                        onReopen={() => {
                                            const el = document.getElementById('results-section');
                                            if (el) {
                                                const y = el.getBoundingClientRect().top + window.pageYOffset - 90;
                                                window.scrollTo({ top: y, behavior: 'smooth' });
                                            }
                                        }}
                                    />
                                )}
                                <div className="flex-1 min-w-0">
                                    {filteredBusinesses.length > 0 ? (
                                        <>
                                            {sortBy === 'grouped_categories' ? (
                                                <div className="space-y-12">
                                                    {Object.entries(
                                                        filteredBusinesses.reduce((acc, business) => {
                                                            const cat = business.main_category || (business.categories && business.categories[0]) || 'אחר';
                                                            if (!acc[cat]) acc[cat] = [];
                                                            acc[cat].push(business);
                                                            return acc;
                                                        }, {})
                                                    ).sort((a, b) => a[0].localeCompare(b[0], 'he')).map(([category, items]) => (
                                                        <div key={category}>
                                                            <h3 className="text-2xl font-bold text-slate-900 mb-6 border-r-4 border-teal-500 pr-3">{category}</h3>
                                                            <div className={cn("grid gap-3 md:gap-8", mobileRailOpen ? "grid-cols-1" : "grid-cols-2", "lg:grid-cols-3", categorySidebarOpen ? "xl:grid-cols-3" : "xl:grid-cols-4")}>
                                                                {items.map(business => (
                                                                    <BusinessCard 
                                                                        key={business.id} 
                                                                        business={business} 
                                                                        recommendationCount={recommendationCounts[business.id] || 0}
                                                                        showOnSale={showOnSale} distanceKm={sortBy === 'distance' ? distanceMap[business.id] : undefined}
                                                                        user={user}
                                                                        onCategoryClick={(cat) => {
                                                                            setSelectedCategories([cat]);
                                                                            const newUrl = new URL(window.location.href);
                                                                            newUrl.searchParams.set('category', cat);
                                                                            window.history.replaceState({}, '', newUrl.toString());
                                                                            setTimeout(() => {
                                                                                document.getElementById('results-section')?.scrollIntoView({ behavior: 'smooth' });
                                                                            }, 100);
                                                                        }}
                                                                    />
                                                                ))}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <>
                                                    <div className={cn("grid gap-3 md:gap-8", mobileRailOpen ? "grid-cols-1" : "grid-cols-2", "lg:grid-cols-3", categorySidebarOpen ? "xl:grid-cols-3" : "xl:grid-cols-4")}>
                                                        {filteredBusinesses.slice(0, visibleCount).map(business => (
                                                           <BusinessCard 
                                                              key={business.id} 
                                                              business={business} 
                                                              recommendationCount={recommendationCounts[business.id] || 0}
                                                              showOnSale={showOnSale} distanceKm={sortBy === 'distance' ? distanceMap[business.id] : undefined}
                                                              user={user}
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
                                                onClick={() => {
                                                    setSelectedCategories([]);
                                                    setSelectedCities([]);
                                                }}
                                                className="mt-6 text-teal-600 font-bold hover:underline"
                                            >
                                                הצג את כל העסקים
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {selectedCategories.length === 0 && selectedCities.length === 0 && (
                            <div className="flex flex-col gap-16 pb-16">
                                <WhyJoinSection hideBusinessCount={hideBusinessCounts} />

                                <div className="container mx-auto px-4">
                                    <RecentReviews reviews={allRecommendations} />
                                </div>
                                <div className="container mx-auto px-4">
                                    <StatsSection 
                                        businessCount={businesses.length} 
                                        reviewCount={allRecommendations.length} 
                                        categoryCount={Object.keys(mainCategoryMap || {}).length}
                                        hideBusinessCount={hideBusinessCounts}
                                    />
                                </div>
                                <CategoryCityLinks />
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}