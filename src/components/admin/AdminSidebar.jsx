import React, { useState, useEffect } from 'react';
import { 
    Zap, Mail, MessageSquare, CalendarOff, AlertCircle, 
    Clock, Edit, CheckCircle, ChevronLeft 
} from 'lucide-react';
import { cn } from "@/lib/utils";

export default function AdminSidebar() {
    const [activeSection, setActiveSection] = useState('');

    const menuItems = [
        { id: 'quick-actions', label: 'פעולות מהירות', icon: Zap },
        { id: 'invite-sender', label: 'שליחת הזמנות', icon: Mail },
        { id: 'contact-messages', label: 'הודעות ממתינות', icon: MessageSquare },
        { id: 'restricted-dates', label: 'ימי איסור שליחה', icon: CalendarOff },
        { id: 'required-alerts', label: 'התראות נדרשות', icon: AlertCircle },
        { id: 'pending-businesses', label: 'עסקים ממתינים', icon: Clock },
        { id: 'pending-changes', label: 'שינויים ממתינים', icon: Edit },
        { id: 'active-businesses', label: 'עסקים פעילים', icon: CheckCircle },
    ];

    const scrollToSection = (id) => {
        const element = document.getElementById(id);
        if (element) {
            const offset = 100; // Header height + padding
            const elementPosition = element.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - offset;

            window.scrollTo({
                top: offsetPosition,
                behavior: "smooth"
            });
            setActiveSection(id);
        }
    };

    // Spy on scroll to update active section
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
                            <Icon className={cn("w-4 h-4", isActive ? "text-teal-600" : "text-slate-400")} />
                            {item.label}
                            {isActive && <ChevronLeft className="w-4 h-4 mr-auto text-teal-400" />}
                        </button>
                    );
                })}
            </nav>
        </div>
    );
}