import { getPublicRecommendations } from '@/lib/publicRecommendations';
import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
    LayoutGrid, MapPin, TrendingUp, Users, ArrowLeft, 
    Briefcase, Building2, Store 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from "@/components/ui/skeleton";

export default function DirectoryPage() {
    const [categories, setCategories] = useState([]);
    const [allOpen, setAllOpen] = useState(false); // phones: the long category list opens on tap
    const [cities, setCities] = useState([]);
    const [stats, setStats] = useState({ businesses: 0, reviews: 0 });
    const [isLoading, setIsLoading] = useState(true);

    // SEO Implementation
    useEffect(() => {
        document.title = "אינדקס עסקים חרדיים - פרסום המונים | קטלוג עסקים מומלצים";
        
        const metaDescription = document.querySelector('meta[name="description"]') || document.createElement('meta');
        metaDescription.name = "description";
        metaDescription.content = "אינדקס העסקים המלא של פרסום המונים. מצאו בעלי מקצוע, שירותים ועסקים בקהילה החרדית. חיפוש לפי קטגוריה, עיר או תחום.";
        document.head.appendChild(metaDescription);

        // Canonical URL
        let linkCanonical = document.querySelector('link[rel="canonical"]') || document.createElement('link');
        linkCanonical.rel = 'canonical';
        linkCanonical.href = window.location.href;
        document.head.appendChild(linkCanonical);

        // Schema.org
        const schema = {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "name": "אינדקס עסקים חרדיים",
            "description": "אינדקס העסקים המלא של פרסום המונים",
            "url": window.location.href,
            "isPartOf": {
                "@type": "WebSite",
                "name": "פרסום המונים",
                "url": window.location.origin
            }
        };

        let script = document.querySelector('#directory-schema');
        if (!script) {
            script = document.createElement('script');
            script.id = 'directory-schema';
            script.type = 'application/ld+json';
            document.head.appendChild(script);
        }
        script.text = JSON.stringify(schema);

    }, []);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [cats, cityList, businesses, recs] = await Promise.all([
                    base44.entities.Category.list(),
                    base44.entities.City.list(),
                    base44.entities.Business.filter({ is_active: true }),
                    getPublicRecommendations()
                ]);

                setCategories(cats || []);
                setCities(cityList || []);
                setStats({
                    businesses: businesses?.length || 0,
                    reviews: recs?.length || 0
                });
            } catch (error) {
                console.error("Error fetching directory data:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, []);

    // Group Categories by first letter (optional, but good for directory)
    // For now, simple grid
    
    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <div className="bg-slate-900 text-white py-16 px-4">
                <div className="container mx-auto max-w-5xl text-center">
                    <h1 className="text-4xl md:text-5xl font-black mb-6">לוח העסקים המרכזי</h1>
                    <p className="text-xl text-slate-300 max-w-2xl mx-auto mb-10">
                        אינדקס העסקים המלא של הקהילה. חפשו לפי תחום, עיר או דפדפו בין הקטגוריות.
                    </p>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                            <div className="text-3xl font-bold text-teal-400 mb-1">{stats.businesses}</div>
                            <div className="text-sm text-slate-300">עסקים פעילים</div>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                            <div className="text-3xl font-bold text-amber-400 mb-1">{stats.reviews}</div>
                            <div className="text-sm text-slate-300">המלצות מאומתות</div>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                            <div className="text-3xl font-bold text-purple-400 mb-1">{categories.length}</div>
                            <div className="text-sm text-slate-300">קטגוריות</div>
                        </div>
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                            <div className="text-3xl font-bold text-blue-400 mb-1">{cities.length}</div>
                            <div className="text-sm text-slate-300">ערים</div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-12 max-w-6xl space-y-16">
                
                {/* Categories Section */}
                <section>
                    <div className="flex items-center gap-3 mb-8">
                        <div className="p-3 bg-teal-100 text-teal-700 rounded-xl">
                            <LayoutGrid className="w-6 h-6" />
                        </div>
                        <h2 className="text-3xl font-bold text-slate-900">קטגוריות ותחומים</h2>
                    </div>

                    {isLoading ? (
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                            {[1,2,3,4,5,6,7,8,9,10].map(i => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                            {categories.map((cat, i) => (
                                <Link 
                                    key={cat.id} 
                                    to={`${createPageUrl("Search")}?category=${encodeURIComponent(cat.name)}`}
                                    className={`bg-white p-4 rounded-xl shadow-sm border border-slate-100 hover:border-teal-500 hover:shadow-md hover:-translate-y-1 transition-all group flex justify-between items-center ${!allOpen && i >= 24 ? "max-md:hidden" : ""}`}
                                >
                                    <span className="font-bold text-slate-700 group-hover:text-teal-700">{cat.name}</span>
                                    <ArrowLeft className="w-4 h-4 text-slate-300 group-hover:text-teal-500 opacity-0 group-hover:opacity-100 transition-all" />
                                </Link>
                            ))}
                        </div>
                    )}
                    {!isLoading && !allOpen && categories.length > 24 && (
                        <Button variant="outline" onClick={() => setAllOpen(true)} className="mt-5 h-12 w-full rounded-full text-base font-bold md:hidden">כל {categories.length} התחומים</Button>
                    )}
                </section>

                {/* Cities Section */}
                <section>
                    <div className="flex items-center gap-3 mb-8">
                        <div className="p-3 bg-blue-100 text-blue-700 rounded-xl">
                            <MapPin className="w-6 h-6" />
                        </div>
                        <h2 className="text-3xl font-bold text-slate-900">אזורי שירות</h2>
                    </div>

                    {isLoading ? (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                             {[1,2,3,4].map(i => <Skeleton key={i} className="h-12 w-full rounded-xl" />)}
                        </div>
                    ) : (
                        <div className="flex flex-wrap gap-3">
                            {cities.map(city => (
                                <Link 
                                    key={city.id} 
                                    to={`${createPageUrl("Search")}?city=${encodeURIComponent(city.name)}`}
                                    className="bg-white px-5 py-2.5 rounded-full shadow-sm border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-400 hover:bg-blue-50 transition-all font-medium"
                                >
                                    {city.name}
                                </Link>
                            ))}
                            <Link 
                                to={`${createPageUrl("Search")}?city=all`}
                                className="px-5 py-2.5 rounded-full border border-dashed border-slate-300 text-slate-500 hover:text-slate-800 hover:border-slate-400 transition-all font-medium"
                            >
                                + כל הארץ
                            </Link>
                        </div>
                    )}
                </section>

                {/* Search CTA */}
                <section className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 md:p-12 text-center text-white relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-full h-full opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
                    <div className="relative z-10 max-w-2xl mx-auto space-y-6">
                        <h3 className="text-3xl font-bold">לא מצאת את מה שחיפשת?</h3>
                        <p className="text-slate-300 text-lg">
                            מנוע החיפוש המתקדם שלנו יעזור לך למצוא בדיוק את בעל המקצוע שאתה צריך, עם סינונים לפי דירוג, זמינות ועוד.
                        </p>
                        <Link to={createPageUrl("Search")} className="inline-block pt-2">
                            <Button size="lg" className="bg-teal-500 hover:bg-teal-600 text-white font-bold px-8 h-14 rounded-full text-lg shadow-lg hover:shadow-teal-500/25">
                                עבור לחיפוש מתקדם
                            </Button>
                        </Link>
                    </div>
                </section>

            </div>
        </div>
    );
}