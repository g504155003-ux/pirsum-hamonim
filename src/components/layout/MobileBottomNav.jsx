import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
    Home, Search, LayoutGrid, Heart, Menu, X 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from "@/lib/utils";
import { openCategoryPanel } from "@/components/categories/useCategoryTree";

export default function MobileBottomNav({ onOpenMenu }) {
    const location = useLocation();
    const [isVisible, setIsVisible] = useState(true);
    const [lastScrollY, setLastScrollY] = useState(0);

    // Hide on scroll down, show on scroll up
    useEffect(() => {
        const handleScroll = () => {
            const currentScrollY = window.scrollY;
            if (currentScrollY > lastScrollY && currentScrollY > 100) {
                setIsVisible(false);
            } else {
                setIsVisible(true);
            }
            setLastScrollY(currentScrollY);
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, [lastScrollY]);

    const items = [
        { label: 'בית', icon: Home, path: createPageUrl("Home") },
        { label: 'חיפוש', icon: Search, path: createPageUrl("Search") },
        { label: 'תחומים', icon: LayoutGrid, path: createPageUrl("Directory"), onClick: openCategoryPanel },
        { label: 'מועדפים', icon: Heart, path: createPageUrl("Favorites") },
    ];

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ y: 100 }}
                    animate={{ y: 0 }}
                    exit={{ y: 100 }}
                    transition={{ damping: 20, stiffness: 300 }}
                    className="fixed bottom-0 left-0 right-0 z-[45] bg-white/95 backdrop-blur-lg border-t border-slate-200 md:hidden shadow-[0_-5px_20px_-5px_rgba(0,0,0,0.1)]"
                >
                    <div className="flex justify-around items-center px-1 py-1">
                        {items.map((item) => {
                            const isActive = location.pathname === item.path;
                            if (item.onClick) {
                                return (
                                    <button
                                        key={item.label}
                                        type="button"
                                        onClick={item.onClick}
                                        className="flex flex-col items-center justify-center min-h-[52px] px-1 py-1.5 rounded-xl text-slate-500 hover:text-slate-900 transition-all flex-1 max-w-[76px]"
                                    >
                                        <item.icon className="w-6 h-6 mb-1" strokeWidth={2} />
                                        <span className="text-[12px] leading-none">{item.label}</span>
                                    </button>
                                );
                            }
                            return (
                                <Link
                                    key={item.label}
                                    to={item.path}
                                    className={cn(
                                        "flex flex-col items-center justify-center min-h-[52px] px-1 py-1.5 rounded-xl transition-all flex-1 max-w-[76px]",
                                        isActive 
                                            ? "text-teal-600 bg-teal-50 font-bold" 
                                            : "text-slate-500 hover:text-slate-900"
                                    )}
                                >
                                    <item.icon className={cn("w-6 h-6 mb-1", isActive && "fill-current")} strokeWidth={isActive ? 2.5 : 2} />
                                    <span className="text-[12px] leading-none">{item.label}</span>
                                </Link>
                            );
                        })}
                        
                        <button
                            onClick={onOpenMenu}
                            className="flex flex-col items-center justify-center min-h-[52px] px-1 py-1.5 rounded-xl text-slate-500 hover:text-slate-900 transition-all flex-1 max-w-[76px]"
                        >
                            <Menu className="w-6 h-6 mb-1" />
                            <span className="text-[12px] leading-none">תפריט</span>
                        </button>
                    </div>
                    {/* Safe area spacer for iPhone X+ */}
                    <div className="h-[env(safe-area-inset-bottom)] bg-white/95" />
                </motion.div>
            )}
        </AnimatePresence>
    );
}