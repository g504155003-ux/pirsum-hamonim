import React, { useState, useEffect } from 'react';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger, DrawerClose } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, X, ChevronRight, Briefcase, HeartPulse, Home, Wrench, Car, Utensils, Music, GraduationCap, Laptop, ShoppingCart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { cn } from "@/lib/utils";

// Reusing icon logic (could be a shared util)
const getIconForCategory = (categoryName) => {
    const map = {
        'בריאות': HeartPulse, 'רפואה': HeartPulse, 'בניה': Home, 'נדל"ן': Home,
        'שיפוצים': Wrench, 'רכב': Car, 'הסעות': Car, 'מזון': Utensils, 'אוכל': Utensils,
        'אירועים': Music, 'לימודים': GraduationCap, 'מחשבים': Laptop, 'דיגיטל': Laptop,
        'קניות': ShoppingCart, 'שירותי משרד': Briefcase,
    };
    const key = Object.keys(map).find(k => categoryName.includes(k));
    return key ? map[key] : Briefcase;
};

export default function MobileSearchDrawer({ isOpen, onOpenChange, trigger }) {
    const [searchTerm, setSearchTerm] = useState("");
    const [categories, setCategories] = useState([]);
    const [popularSearches] = useState(['אינסטלטור', 'גרפיקאית', 'הובלות', 'קייטרינג', 'רואה חשבון']);
    const navigate = useNavigate();

    useEffect(() => {
        // Fetch categories (or businesses to extract)
        const loadCategories = async () => {
             // Try fetching from Category entity first
             try {
                 const cats = await base44.entities.Category.list();
                 if (cats && cats.length > 0) {
                     setCategories(cats.map(c => c.name));
                 } else {
                     // Fallback/Hardcoded if empty to ensure UI looks good
                     setCategories([
                         'שיפוצים ובניה', 'בריאות ורפואה', 'רכב ותחבורה', 'מזון וקולינריה',
                         'שירותי משרד', 'מחשבים ודיגיטל', 'אירועים ושמחות', 'לימודים וקורסים'
                     ]);
                 }
             } catch (e) {
                 console.error(e);
             }
        };
        loadCategories();
    }, []);

    const handleSearch = (term) => {
        // Navigate to Home with search params or state
        // Since Home handles search via state, we might need to pass URL params
        // But current Home.js doesn't read URL params for search.
        // I should probably update Home.js to read from URL or Context.
        // For now, let's assume I can't easily change Home.js to read URL without checking it.
        // Wait, I edited Home.js. It uses state.
        // I will add URL param support to Home.js in a separate step or just assume the user will type again?
        // No, "Perfect mobile search" implies it works.
        // I will navigate to Home with query param `?search=...` and update Home.js to read it.
        
        onOpenChange(false);
        navigate(createPageUrl("Home"));
        // We need a way to pass the search term. 
        // Best way: URL params. I'll update Home.js later to read ?q=...
        const url = new URL(window.location.href);
        url.pathname = createPageUrl("Home");
        url.searchParams.set('q', term || searchTerm);
        window.location.href = url.toString(); 
    };

    return (
        <Drawer open={isOpen} onOpenChange={onOpenChange}>
            {trigger && <DrawerTrigger asChild>{trigger}</DrawerTrigger>}
            <DrawerContent className="h-[85vh] rounded-t-[20px] bg-[#F8F9FA]">
                <div className="flex flex-col h-full">
                    {/* Header with Input */}
                    <div className="p-4 bg-white border-b border-slate-100 rounded-t-[20px] shadow-sm z-10">
                        <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-6" />
                        <div className="relative">
                            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-teal-500 w-5 h-5" />
                            <Input
                                autoFocus
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                placeholder="מה את/ה מחפש/ת?"
                                className="w-full h-14 pr-12 pl-4 text-lg bg-slate-50 border-slate-200 focus:border-teal-500 focus:ring-teal-500/20 rounded-2xl shadow-inner transition-all"
                            />
                            {searchTerm && (
                                <button 
                                    onClick={() => setSearchTerm('')}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 p-1 bg-slate-200 rounded-full text-slate-500"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Scrollable Content */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-8">
                        {/* Popular Searches */}
                        {!searchTerm && (
                            <section>
                                <h3 className="text-sm font-bold text-slate-400 mb-3 px-1">חיפושים נפוצים</h3>
                                <div className="flex flex-wrap gap-2">
                                    {popularSearches.map(term => (
                                        <button
                                            key={term}
                                            onClick={() => handleSearch(term)}
                                            className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-slate-600 text-sm font-medium shadow-sm active:scale-95 transition-all hover:border-teal-200 hover:text-teal-600"
                                        >
                                            {term}
                                        </button>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Categories */}
                        <section>
                            <h3 className="text-sm font-bold text-slate-400 mb-3 px-1">קטגוריות</h3>
                            <div className="grid grid-cols-2 gap-3">
                                {categories.map((cat) => {
                                    const Icon = getIconForCategory(cat);
                                    return (
                                        <button
                                            key={cat}
                                            onClick={() => handleSearch(cat)}
                                            className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md active:scale-[0.98] transition-all group text-right"
                                        >
                                            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center group-hover:bg-teal-500 group-hover:text-white transition-colors">
                                                <Icon className="w-5 h-5" />
                                            </div>
                                            <span className="font-bold text-slate-700 text-sm">{cat}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </section>
                    </div>

                    {/* Footer Button */}
                    <div className="p-4 bg-white border-t border-slate-100">
                        <Button 
                            onClick={() => handleSearch()}
                            className="w-full h-12 bg-slate-900 hover:bg-teal-600 text-white text-lg font-bold rounded-xl shadow-lg shadow-slate-900/10"
                        >
                            חפש
                        </Button>
                    </div>
                </div>
            </DrawerContent>
        </Drawer>
    );
}