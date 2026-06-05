import React, { useState, useEffect } from 'react';
import { 
    Zap, Mail, MessageSquare, CalendarOff, AlertCircle, 
    Clock, Edit, CheckCircle, ChevronLeft, Star, Image, Palette, Building2, Settings, Trophy, Layers,
    Bell, ArrowUpCircle, Newspaper, SlidersHorizontal, Globe, FileSearch
} from 'lucide-react';
import { cn } from "@/lib/utils";

function Badge({ count }) {
    if (!count || count === 0) return null;
    return (
        <span className="mr-auto bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center leading-none">
            {count}
        </span>
    );
}

export default function AdminSidebar({ counts = {}, onItemClick, activeSectionProp }) {
    const [activeSection, setActiveSection] = useState('');

    const menuItems = [
        { id: 'system-settings', label: 'הגדרות מערכת', icon: Settings },
        { id: 'quick-actions', label: 'פעולות מהירות', icon: Zap },
        { id: 'invite-sender', label: 'שליחת הזמנות', icon: Mail },
        { id: 'designer-invites', label: 'הזמנות לגרפיקאים', icon: Palette },
        { id: 'contact-messages', label: 'הודעות ממתינות', icon: MessageSquare, countKey: 'contactMessages' },
        { id: 'pending-recommendations', label: 'המלצות ממתינות', icon: Star, countKey: 'pendingRecommendations' },
        { id: 'featured-banners', label: 'ניהול באנרים', icon: Image },
        { id: 'boost-businesses', label: 'קידום עסקים בבית', icon: Trophy },
        { id: 'restricted-dates', label: 'ימי איסור שליחה', icon: CalendarOff },
        { id: 'required-alerts', label: 'התראות נדרשות', icon: AlertCircle, countKey: 'requiredAlerts' },
        { id: 'draft-businesses', label: '🖊️ טיוטות פעילות', icon: Edit, countKey: 'draftBusinesses' },
        { id: 'pending-businesses', label: 'עסקים ממתינים', icon: Clock, countKey: 'pendingBusinesses' },
        { id: 'pending-changes', label: 'שינויים ממתינים', icon: Edit, countKey: 'pendingChanges' },
        { id: 'active-businesses', label: 'עסקים פעילים', icon: CheckCircle },
        { id: 'menu-config', label: 'ניהול תפריט ניווט', icon: Building2 },
        { id: 'category-manager', label: 'ניהול קטגוריות', icon: Layers },
        { id: 'notification-recipients', label: 'נמענים להתראות מנהל', icon: Bell },
        { id: 'update-sender', label: 'עדכון שדרוג מערכת', icon: ArrowUpCircle },
        { id: 'newsletter-manager', label: 'ניוזלטר מבצעים', icon: Newspaper },
        { id: 'hero-carousel', label: 'קרוסלת עסקים בבית', icon: SlidersHorizontal },
        { id: 'bulk-category-pages', label: 'עמודי קטגוריה-עיר לגוגל', icon: Globe },
        { id: 'bulk-business-seo-pages', label: 'עמודי עסק-קטגוריה-עיר', icon: FileSearch },
    ];

    const scrollToSection = (id) => {
        if (onItemClick) {
            onItemClick(id);
            setActiveSection(id);
        } else {
            const element = document.getElementById(id);
            if (element) {
                const offset = 100;
                const elementPosition = element.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - offset;
                window.scrollTo({ top: offsetPosition, behavior: "smooth" });
                setActiveSection(id);
            }
        }
    };

    useEffect(() => {
        const handleScroll = () => {
            let current = '';
            for (const item of menuItems) {
                const element = document.getElementById(item.id);
                if (element) {
                    const rect = element.getBoundingClientRect();
                    if (rect.top <= 150 && rect.bottom >= 150) {
                        current = item.id;
                        break;
                    }
                }
            }
            if (current) setActiveSection(current);
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto hidden lg:block w-72 flex-shrink-0">
            <h3 className="text-slate-900 font-bold mb-4 px-2">תפריט ניהול</h3>
            <nav className="space-y-1">
                {menuItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeSection === item.id;
                    const count = item.countKey ? (counts[item.countKey] || 0) : 0;
                    return (
                        <button
                            key={item.id}
                            onClick={() => scrollToSection(item.id)}
                            className={cn(
                                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                                isActive 
                                    ? "bg-teal-50 text-teal-700 shadow-sm" 
                                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            )}
                        >
                            <Icon className={cn("w-4 h-4 flex-shrink-0", isActive ? "text-teal-600" : "text-slate-400")} />
                            <span className="flex-1 text-right">{item.label}</span>
                            <Badge count={count} />
                            {isActive && !count && <ChevronLeft className="w-4 h-4 text-teal-400" />}
                        </button>
                    );
                })}
            </nav>
        </div>
    );
}