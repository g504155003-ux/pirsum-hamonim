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
                    ]);
                }
            } catch (error) {
                console.error("Failed to fetch categories:", error);
                setCategories([
                    'שיפוצים ובניה', 'בריאות ורפואה', 'רכב ותחבורה', 'מזון וקולינריה',
                    'שירותי משרד', 'מחשבים ודיגיטל', 'אירועים ושמחות', 'לימודים וקורסים'
                ]);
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
                            "block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-slate-50 hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground group",
                            className
                        )}
                        {...props}
                    >
                        <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600 group-hover:bg-teal-100 group-hover:text-teal-700 transition-colors">
                                {Icon && <Icon className="h-4 w-4" />}
                            </div>
                            <div className="text-sm font-medium leading-none text-slate-700 group-hover:text-slate-900">{title}</div>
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
                    <NavigationMenuTrigger className="bg-transparent text-base font-medium text-slate-600 hover:text-teal-600 focus:text-teal-600 data-[state=open]:text-teal-600">
                        <LayoutGrid className="w-4 h-4 ml-2" />
                        קטגוריות
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                        <ul className="grid w-[400px] gap-3 p-4 md:w-[500px] md:grid-cols-2 lg:w-[600px] bg-white rounded-xl shadow-xl border border-slate-100">
                            {categories.map((category) => (
                                <ListItem
                                    key={category}
                                    title={category}
                                    href={`${createPageUrl("Home")}?q=${encodeURIComponent(category)}`}
                                    icon={getIconForCategory(category)}
                                />
                            ))}
                        </ul>
                        <div className="p-4 bg-slate-50 border-t border-slate-100 rounded-b-xl flex justify-between items-center">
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