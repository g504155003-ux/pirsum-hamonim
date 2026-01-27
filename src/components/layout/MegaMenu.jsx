import React, { useState, useEffect } from 'react';
import { 
    Sheet, 
    SheetContent, 
    SheetHeader, 
    SheetTitle, 
    SheetTrigger,
    SheetDescription
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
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

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const cats = await base44.entities.Category.list();
                if (cats && cats.length > 0) {
                    setCategories(cats.map(c => c.name).sort());
                } else {
                    setCategories([
                        'שיפוצים ובניה', 'בריאות ורפואה', 'רכב ותחבורה', 'מזון וקולינריה',
                        'שירותי משרד', 'מחשבים ודיגיטל', 'אירועים ושמחות', 'לימודים וקורסים'
                    ].sort());
                }
            } catch (error) {
                console.error("Failed to fetch categories:", error);
            }
        };
        fetchCategories();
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
                    <div className="grid gap-2 pb-8">
                        {categories.map((category) => {
                            const Icon = getIconForCategory(category);
                            return (
                                <Link
                                    key={category}
                                    to={`${createPageUrl("Home")}?q=${encodeURIComponent(category)}`}
                                    onClick={() => setIsOpen(false)}
                                    className="group flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-all duration-200"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-slate-100 text-slate-400 group-hover:border-teal-100 group-hover:bg-teal-50 group-hover:text-teal-600 transition-all shadow-sm">
                                            <Icon className="h-4 w-4" />
                                        </div>
                                        <span className="text-sm font-bold text-slate-700 group-hover:text-teal-700 transition-colors">
                                            {category}
                                        </span>
                                    </div>
                                    <ChevronLeft className="w-4 h-4 text-slate-300 group-hover:text-teal-400 opacity-0 group-hover:opacity-100 transform translate-x-1 group-hover:translate-x-0 transition-all" />
                                </Link>
                            );
                        })}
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