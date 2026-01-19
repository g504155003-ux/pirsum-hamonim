import React, { useState, useEffect } from 'react';
import { 
    NavigationMenu, 
    NavigationMenuContent, 
    NavigationMenuItem, 
    NavigationMenuLink, 
    NavigationMenuList, 
    NavigationMenuTrigger, 
    navigationMenuTriggerStyle 
} from "@/components/ui/navigation-menu";
import { Link } from 'react-router-dom';
import { cn } from "@/lib/utils";
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { 
    Briefcase, HeartPulse, Home, Wrench, Car, Utensils, Music, 
    GraduationCap, Laptop, ShoppingCart, LayoutGrid, Hammer, Truck 
} from 'lucide-react';

// Shared utility for icons (same as MobileSearchDrawer)
const getIconForCategory = (categoryName) => {
    const map = {
        'בריאות': HeartPulse, 'רפואה': HeartPulse, 'בניה': Home, 'נדל"ן': Home,
        'שיפוצים': Hammer, 'רכב': Car, 'הסעות': Truck, 'מזון': Utensils, 'אוכל': Utensils,
        'אירועים': Music, 'לימודים': GraduationCap, 'מחשבים': Laptop, 'דיגיטל': Laptop,
        'קניות': ShoppingCart, 'שירותי משרד': Briefcase,
    };
    const key = Object.keys(map).find(k => categoryName.includes(k));
    return key ? map[key] : Briefcase; // Default icon
};

export default function MegaMenu() {
    const [categories, setCategories] = useState([]);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const cats = await base44.entities.Category.list();
                if (cats && cats.length > 0) {
                    setCategories(cats.map(c => c.name));
                } else {
                    // Fallback categories if none exist
                    setCategories([
                        'שיפוצים ובניה', 'בריאות ורפואה', 'רכב ותחבורה', 'מזון וקולינריה',
                        'שירותי משרד', 'מחשבים ודיגיטל', 'אירועים ושמחות', 'לימודים וקורסים'
                    ].sort());
                }
            } catch (error) {
                console.error("Failed to fetch categories:", error);
                setCategories([
                    'שיפוצים ובניה', 'בריאות ורפואה', 'רכב ותחבורה', 'מזון וקולינריה',
                    'שירותי משרד', 'מחשבים ודיגיטל', 'אירועים ושמחות', 'לימודים וקורסים'
                ].sort());
            }
        };
        fetchCategories();
    }, []);

    const ListItem = React.forwardRef(({ className, title, children, icon: Icon, ...props }, ref) => {
        return (
            <li>
                <NavigationMenuLink asChild>
                    <a
                    ref={ref}
                    className={cn(
                        "block select-none space-y-1 rounded-lg p-2.5 leading-none no-underline outline-none transition-colors hover:bg-slate-50 hover:text-teal-700 focus:bg-slate-50 focus:text-teal-700 group border border-transparent hover:border-slate-100",
                        className
                    )}
                    {...props}
                    >
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-teal-50 text-teal-600 group-hover:bg-teal-100 group-hover:text-teal-700 transition-colors shadow-sm">
                                {Icon && <Icon className="h-3.5 w-3.5" />}
                            </div>
                            <div className="text-sm font-semibold leading-none text-slate-700 group-hover:text-slate-900">{title}</div>
                        </div>
                        {/* Optional description support if needed in future */}
                        {children && (
                            <p className="line-clamp-2 text-sm leading-snug text-muted-foreground mt-1 mr-11">
                                {children}
                            </p>
                        )}
                    </a>
                </NavigationMenuLink>
            </li>
        );
    });
    ListItem.displayName = "ListItem";

    return (
        <NavigationMenu dir="rtl">
            <NavigationMenuList>
                <NavigationMenuItem>
                    <NavigationMenuTrigger className="group inline-flex h-10 w-max items-center justify-center rounded-md bg-transparent px-2 py-2 text-base font-medium text-slate-600 transition-colors hover:text-teal-600 focus:text-teal-600 focus:outline-none disabled:pointer-events-none disabled:opacity-50 data-[active]:text-teal-600 data-[state=open]:text-teal-600">
                        <LayoutGrid className="w-4 h-4 ml-2" />
                        קטגוריות
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                        <ul className="grid w-[340px] gap-4 p-6 md:w-[768px] md:grid-cols-3 lg:w-[1200px] lg:grid-cols-5 bg-white rounded-xl shadow-2xl border border-slate-100">
                            {categories.map((category) => (
                                <ListItem
                                    key={category}
                                    title={category}
                                    href={`${createPageUrl("Home")}?q=${encodeURIComponent(category)}`}
                                    icon={getIconForCategory(category)}
                                />
                            ))}
                        </ul>
                        <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 rounded-b-lg flex justify-between items-center">
                            <span className="text-xs text-slate-500">
                                מחפש משהו אחר?
                            </span>
                            <Link 
                                to={createPageUrl("Home")}
                                className="text-xs font-bold text-teal-600 hover:underline"
                            >
                                צפה בכל העסקים &rarr;
                            </Link>
                        </div>
                    </NavigationMenuContent>
                </NavigationMenuItem>
            </NavigationMenuList>
        </NavigationMenu>
    );
}