import React, { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { 
    Home, 
    User, 
    LogOut, 
    LayoutDashboard, 
    Heart, 
    Settings, 
    Phone, 
    Info, 
    FileText, 
    Shield, 
    ChevronLeft,
    Menu,
    LayoutGrid,
    Search,
    Map,
    Mail,
    Sparkles
} from 'lucide-react';

export default function MobileSidebar({ isOpen, onOpenChange, user }) {
    const navigate = useNavigate();
    const [categories, setCategories] = useState([]);

    useEffect(() => {
        // Fetch categories for sidebar menu
        base44.entities.Category.list()
            .then(cats => {
                if (cats && cats.length > 0) setCategories(cats);
                else setCategories([{name: 'בניה ושיפוצים'}, {name: 'רכב'}, {name: 'בריאות'}]); // Fallback
            })
            .catch(() => {});
    }, []);

    const handleNavigation = (path) => {
        navigate(path);
        onOpenChange(false);
    };

    const menuItems = [
        { icon: Home, label: "עמוד הבית", path: createPageUrl("Home") },
        // { icon: Sparkles, label: "מוצא השירותים", path: "/ServiceFinder" }, // מוסתר לעת עתה
        { icon: Sparkles, label: "מה חדש", path: "/newest" },
        { icon: LayoutGrid, label: "אינדקס עסקים", path: createPageUrl("Directory") },
        { icon: FileText, label: "מאמרים וטיפים", path: "/articles" },
        { icon: Search, label: "חיפוש מתקדם", path: createPageUrl("Search") },
        { icon: Map, label: "עסקים במפה", path: createPageUrl("BusinessMap") },
        { icon: Info, label: "אודות", path: createPageUrl("About") },
        { icon: FileText, label: "שאלות ותשובות", path: createPageUrl("FAQ") },
        { icon: Phone, label: "צור קשר", path: createPageUrl("Contact") },
    ];

    const legalItems = [
        { icon: FileText, label: "תקנון", path: createPageUrl("TermsOfService") },
        { icon: Shield, label: "מדיניות פרטיות", path: createPageUrl("PrivacyPolicy") },
    ];

    return (
        <Sheet open={isOpen} onOpenChange={onOpenChange}>
            <SheetContent side="right" className="w-[85vw] sm:w-[380px] p-0 border-l-0 [&>button]:text-white">
                <div className="flex flex-col h-full bg-[#F8F9FA]">
                    {/* User Header */}
                    <div className="p-6 bg-slate-900 text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-full h-full opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
                        <div className="relative z-10 flex items-center gap-4">
                            <div className="w-14 h-14 rounded-full bg-white/10 border-2 border-white/20 flex items-center justify-center text-2xl font-bold text-white shadow-lg">
                                {user ? user.full_name?.charAt(0) : <User className="w-6 h-6" />}
                            </div>
                            <div>
                                {user ? (
                                    <>
                                        <h3 className="font-bold text-lg">{user.full_name}</h3>
                                        <p className="text-slate-400 text-sm truncate max-w-[180px]">{user.email}</p>
                                    </>
                                ) : (
                                    <>
                                        <h3 className="font-bold text-lg">אורח</h3>
                                        <button 
                                            onClick={() => base44.auth.redirectToLogin(window.location.href)}
                                            className="text-teal-400 text-sm font-bold hover:text-teal-300 underline underline-offset-4"
                                        >
                                            התחבר / הירשם
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Scrollable Menu */}
                    <div className="flex-1 overflow-y-auto py-6 px-4 space-y-6">
                        
                        {/* Main Actions for User */}
                        {user && (
                            <div className="grid grid-cols-2 gap-3">
                                <Button 
                                    onClick={() => handleNavigation(createPageUrl("Dashboard"))}
                                    className="h-auto py-4 flex flex-col gap-2 bg-white hover:bg-teal-50 text-slate-700 hover:text-teal-700 border border-slate-100 shadow-sm"
                                    variant="ghost"
                                >
                                    <LayoutDashboard className="w-6 h-6 text-teal-500" />
                                    <span className="text-xs font-bold">לוח בקרה</span>
                                </Button>
                                <Button 
                                    onClick={() => handleNavigation(createPageUrl("Favorites"))}
                                    className="h-auto py-4 flex flex-col gap-2 bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-100 shadow-sm"
                                    variant="ghost"
                                >
                                    <Heart className="w-6 h-6 text-rose-500" />
                                    <span className="text-xs font-bold">מועדפים</span>
                                </Button>
                            </div>
                        )}

                        {/* מעצב מיילים */}
                        {user && (
                            <div className="bg-white rounded-2xl p-2 border border-slate-100 shadow-sm">
                                <div className="flex items-center gap-3 p-3 border-b border-slate-100 mb-1">
                                    <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
                                        <Mail className="w-4 h-4" />
                                    </div>
                                    <span className="font-bold text-slate-700 text-sm">מעצב מיילים</span>
                                </div>
                                <button onClick={() => handleNavigation('/EmailDesigner?new=1')} className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-teal-50 text-slate-600 text-sm text-right">
                                    <ChevronLeft className="w-3.5 h-3.5 text-slate-300" />
                                    <span className="flex-grow">מייל חדש</span>
                                </button>
                                <button onClick={() => handleNavigation('/EmailDrafts')} className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-teal-50 text-slate-600 text-sm text-right">
                                    <ChevronLeft className="w-3.5 h-3.5 text-slate-300" />
                                    <span className="flex-grow">הטיוטות שלי</span>
                                </button>
                                <button onClick={() => handleNavigation('/EmailTemplates')} className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-teal-50 text-slate-600 text-sm text-right">
                                    <ChevronLeft className="w-3.5 h-3.5 text-slate-300" />
                                    <span className="flex-grow">התבניות שלי</span>
                                </button>
                                <button onClick={() => handleNavigation('/EmailSent')} className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-teal-50 text-slate-600 text-sm text-right">
                                    <ChevronLeft className="w-3.5 h-3.5 text-slate-300" />
                                    <span className="flex-grow">נשלחו</span>
                                </button>
                            </div>
                        )}

                        {/* Navigation Links */}
                        <div className="space-y-1 bg-white rounded-2xl p-2 border border-slate-100 shadow-sm">
                            {menuItems.map((item) => (
                                <button
                                    key={item.label}
                                    onClick={() => handleNavigation(item.path)}
                                    className="w-full flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors text-slate-600 font-medium text-right group"
                                >
                                    <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 group-hover:text-teal-600 group-hover:bg-teal-50 transition-all">
                                        <item.icon className="w-4 h-4" />
                                    </div>
                                    <span className="flex-grow">{item.label}</span>
                                    <ChevronLeft className="w-4 h-4 text-slate-300 group-hover:text-teal-500" />
                                </button>
                            ))}
                        </div>

                        {/* Categories Accordion */}
                        <div className="bg-white rounded-2xl p-2 border border-slate-100 shadow-sm">
                            <Accordion type="single" collapsible className="w-full border-0">
                                <AccordionItem value="categories" className="border-0">
                                    <AccordionTrigger className="px-3 py-2 hover:no-underline hover:bg-slate-50 rounded-xl">
                                        <div className="flex items-center gap-4 text-slate-600 font-medium">
                                            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500">
                                                <LayoutDashboard className="w-4 h-4" />
                                            </div>
                                            <span>קטגוריות</span>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="pt-2 pb-0 px-2">
                                        <div className="grid grid-cols-2 gap-2">
                                            {categories.map((cat, idx) => (
                                                <button
                                                    key={idx}
                                                    onClick={() => handleNavigation(createPageUrl("Home") + `?q=${encodeURIComponent(cat.name || cat)}`)}
                                                    className="text-right p-2 text-sm text-slate-500 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                                                >
                                                    {cat.name || cat}
                                                </button>
                                            ))}
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            </Accordion>
                        </div>

                        {/* Legal */}
                        <div className="space-y-1">
                            {legalItems.map((item) => (
                                <button
                                    key={item.label}
                                    onClick={() => handleNavigation(item.path)}
                                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-400 hover:text-slate-600 transition-colors"
                                >
                                    <item.icon className="w-4 h-4" />
                                    <span>{item.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Footer / Logout */}
                    {user && (
                        <div className="p-4 border-t border-slate-200 bg-white">
                            <Button 
                                onClick={() => base44.auth.logout()}
                                variant="outline" 
                                className="w-full border-red-100 text-red-600 hover:bg-red-50 hover:text-red-700"
                            >
                                <LogOut className="w-4 h-4 ml-2" />
                                התנתק
                            </Button>
                        </div>
                    )}
                </div>
            </SheetContent>
        </Sheet>
    );
}