import React, { useState, useEffect, useMemo } from 'react';
import { 
    Sheet, 
    SheetContent, 
    SheetHeader, 
    SheetTitle, 
    SheetTrigger,
    SheetDescription
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Link } from 'react-router-dom';
import { cn } from "@/lib/utils";
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { 
    Briefcase, HeartPulse, Home, Wrench, Car, Utensils, Music, 
    GraduationCap, Laptop, ShoppingCart, LayoutGrid, Hammer, Truck,
    ChevronLeft, Search
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { differenceInDays, addDays } from 'date-fns';

// Shared utility for icons
const getIconForCategory = (categoryName) => {
    const map = {
        'בריאות': HeartPulse, 'רפואה': HeartPulse, 'בניה': Home, 'נדל"ן': Home,
        'שיפוצים': Hammer, 'רכב': Car, 'הסעות': Truck, 'מזון': Utensils, 'אוכל': Utensils,
        'אירועים': Music, 'לימודים': GraduationCap, 'מחשבים': Laptop, 'דיגיטל': Laptop,
        'קניות': ShoppingCart, 'שירותי משרד': Briefcase,
    };
    const key = Object.keys(map).find(k => categoryName.includes(k));
    return key ? map[key] : Briefcase;
};

export default function MegaMenu() {
    const [categories, setCategories] = useState([]);
    const [isOpen, setIsOpen] = useState(false);

    const groupedCategories = useMemo(() => {
        const grouped = {};
        categories.forEach(cat => {
            if (!cat) return;
            const firstLetter = cat.trim().charAt(0);
            if (!grouped[firstLetter]) grouped[firstLetter] = [];
            grouped[firstLetter].push(cat);
        });
        return Object.keys(grouped).sort().map(letter => ({
            letter,
            items: grouped[letter].sort()
        }));
    }, [categories]);

    useEffect(() => {
        const fetchCategoriesFromActiveBusinesses = async () => {
            try {
                // Fetch only active businesses
                const businesses = await base44.entities.Business.filter({ is_active: true }, undefined, 1000);
                
                // Logic to check if business is currently promoted/active based on subscription (Same as Home page)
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

                const validBusinesses = businesses.filter(isBusinessActiveSubscription);
                
                // Extract unique categories from valid businesses
                const categorySet = new Set();
                validBusinesses.forEach(business => {
                    if (business.categories && Array.isArray(business.categories)) {
                        business.categories.forEach(cat => {
                            if (cat && typeof cat === 'string') {
                                categorySet.add(cat.trim());
                            }
                        });
                    }
                });

                const uniqueCategories = Array.from(categorySet).sort();
                
                if (uniqueCategories.length > 0) {
                    setCategories(uniqueCategories);
                } else {
                    // Fallback only if absolutely no active businesses found (rare in prod, common in dev)
                     const cats = await base44.entities.Category.list();
                     if (cats && cats.length > 0) {
                         setCategories(cats.map(c => c.name).sort());
                     }
                }
            } catch (error) {
                console.error("Failed to fetch categories from businesses:", error);
            }
        };
        fetchCategoriesFromActiveBusinesses();
    }, []);

    return (
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
                <Button 
                    variant="ghost" 
                    className="group inline-flex h-10 items-center justify-center rounded-md bg-transparent px-2 py-2 text-base font-medium text-slate-600 transition-colors hover:text-teal-600 hover:bg-teal-50 focus:outline-none data-[state=open]:bg-teal-50 data-[state=open]:text-teal-600"
                >
                    <LayoutGrid className="w-4 h-4 ml-2 group-hover:text-teal-600 transition-colors" />
                    קטגוריות
                </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[340px] sm:w-[400px] p-0 flex flex-col h-full border-l border-slate-100 shadow-2xl">
                <SheetHeader className="p-6 border-b border-slate-50 bg-white/50 backdrop-blur-sm sticky top-0 z-10">
                    <SheetTitle className="flex items-center gap-2 text-xl font-black text-slate-900">
                        <span className="bg-teal-50 p-2 rounded-lg text-teal-600">
                            <LayoutGrid className="w-5 h-5" />
                        </span>
                        כל הקטגוריות
                    </SheetTitle>
                    <SheetDescription className="text-sm text-slate-500 mr-1">
                        בחר קטגוריה לצפייה בעסקים
                    </SheetDescription>
                </SheetHeader>

                <ScrollArea className="flex-1 px-4 py-4" dir="rtl">
                    <div className="pb-8">
                        <Accordion type="single" collapsible className="w-full">
                            {groupedCategories.map(({ letter, items }) => (
                                <AccordionItem key={letter} value={letter} className="border-b border-slate-50 last:border-0">
                                    <AccordionTrigger className="hover:no-underline py-3 px-2 hover:bg-slate-50/50 rounded-lg transition-colors">
                                        <div className="flex items-center gap-3 w-full">
                                            <span className="w-8 h-8 flex items-center justify-center bg-teal-50 text-teal-700 font-black rounded-lg text-lg shadow-sm">
                                                {letter}
                                            </span>
                                            <span className="text-xs text-slate-400 font-medium">
                                                ({items.length} קטגוריות)
                                            </span>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent>
                                        <div className="grid gap-1 pr-3 pl-1 py-2">
                                            {items.map((category) => {
                                                const Icon = getIconForCategory(category);
                                                return (
                                                    <Link
                                                        key={category}
                                                        to={`${createPageUrl("Home")}?category=${encodeURIComponent(category)}`}
                                                        onClick={() => setIsOpen(false)}
                                                        className="group flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-all duration-200"
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-white border border-slate-100 text-slate-400 group-hover:border-teal-100 group-hover:bg-teal-50 group-hover:text-teal-600 transition-all">
                                                                <Icon className="h-3.5 w-3.5" />
                                                            </div>
                                                            <span className="text-sm font-medium text-slate-600 group-hover:text-teal-700 transition-colors">
                                                                {category}
                                                            </span>
                                                        </div>
                                                        <ChevronLeft className="w-3.5 h-3.5 text-slate-300 group-hover:text-teal-400 opacity-0 group-hover:opacity-100 transform translate-x-1 group-hover:translate-x-0 transition-all" />
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    </div>
                </ScrollArea>

                <div className="p-4 border-t border-slate-100 bg-slate-50/50">
                    <Button 
                        onClick={() => setIsOpen(false)} 
                        variant="outline" 
                        className="w-full justify-center gap-2 bg-white hover:bg-slate-50 text-slate-600 border-slate-200"
                        asChild
                    >
                        <Link to={createPageUrl("Search")}>
                            <Search className="w-4 h-4" />
                            חיפוש מתקדם
                        </Link>
                    </Button>
                </div>
            </SheetContent>
        </Sheet>
    );
}