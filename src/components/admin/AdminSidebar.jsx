import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
    Zap, Mail, MessageSquare, CalendarOff, AlertCircle, 
    Clock, Edit, CheckCircle, ChevronLeft, Star, Image, Palette, Building2, Settings, Trophy, Layers,
    Bell, ArrowUpCircle, Newspaper, SlidersHorizontal, Globe, FileSearch, Megaphone, LayoutTemplate, Trash2, Flame, PhoneCall, ShoppingBasket, BarChart3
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

export default function AdminSidebar({ counts = {}, activeSection = 'system-settings', onSectionChange }) {
    const navigate = useNavigate();

    // סקשנים של עסקים — מוצגים יחד
    const businessSections = new Set(['required-alerts', 'draft-businesses', 'pending-businesses', 'pending-changes', 'active-businesses']);

    const menuItems = [
        { id: 'system-settings', label: 'הגדרות מערכת', icon: Settings },
        { id: 'traffic-report', label: 'דוח תנועה אמיתית', icon: BarChart3, route: '/TrafficReport' },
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
        { id: 'email-campaigns', label: 'קמפייני מיילים', icon: Megaphone },
        { id: 'newsletter-manager', label: 'ניוזלטר מבצעים', icon: Newspaper },
        { id: 'promo-businesses', label: 'עסקים עם מבצע', icon: Flame, route: '/AdminPromoBusinesses' },
        { id: 'product-categories', label: 'תחומי מוצרים (השוואת מחירים)', icon: ShoppingBasket, route: '/AdminProductCategories' },
        { id: 'hero-carousel', label: 'קרוסלת עסקים בבית', icon: SlidersHorizontal },
        { id: 'bulk-category-pages', label: 'עמודי קטגוריה-עיר לגוגל', icon: Globe },
        { id: 'bulk-business-seo-pages', label: 'עמודי עסק-קטגוריה-עיר', icon: FileSearch },
        { id: 'landing-pages', label: 'דפי נחיתה של עסקים', icon: LayoutTemplate },
        { id: 'deletion-requests', label: 'בקשות מחיקת עסק', icon: Trash2, countKey: 'pendingDeletionRequests' },
        { id: 'tzintuk-users', label: 'משתמשי צינתוקים', icon: PhoneCall, countKey: 'tzintukUsers' },
    ];

    const handleClick = (id) => {
        if (onSectionChange) onSectionChange(id);
    };

    const go = (id) => {
        const item = menuItems.find((m) => m.id === id);
        if (item?.route) navigate(item.route); else handleClick(id);
    };

    return (
        <>
        {/* phones and tablets: the side menu becomes one picker */}
        <label className="block w-full lg:hidden">
            <span className="mb-1.5 block text-sm font-bold text-slate-900">תפריט ניהול</span>
            <select value={activeSection} onChange={(e) => go(e.target.value)} className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-base font-bold text-slate-800 shadow-sm">
                {menuItems.map((m) => {
                    const count = m.countKey ? (counts[m.countKey] || 0) : 0;
                    return <option key={m.id} value={m.id}>{m.label}{count ? ` (${count})` : ''}</option>;
                })}
            </select>
        </label>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto hidden lg:block w-72 flex-shrink-0">
            <h3 className="text-slate-900 font-bold mb-4 px-2">תפריט ניהול</h3>
            <nav className="space-y-1">
                {menuItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = businessSections.has(item.id)
                        ? businessSections.has(activeSection)  // כל ה-5 דולקים כשאחד מהם פעיל
                        : activeSection === item.id;
                    const count = item.countKey ? (counts[item.countKey] || 0) : 0;
                    return (
                        <button
                            key={item.id}
                            onClick={() => item.route ? navigate(item.route) : handleClick(item.id)}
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
        </>
    );
}