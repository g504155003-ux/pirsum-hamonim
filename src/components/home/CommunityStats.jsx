import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, TrendingUp, Star, BookOpen, Building2, ChevronDown } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
} from '@/components/ui/dropdown-menu';

const METRICS = [
    { icon: Users, value: '24/6', label: 'זמינות בקהילה' },
    { icon: TrendingUp, value: 18, label: 'תחומים וקטגוריות' },
    { icon: Star, value: 117, label: 'המלצות מאומתות' },
];

export default function CommunityStats() {
    return (
        <section className="py-16 md:py-20 bg-[#F8F9FA]">
            <div className="container mx-auto px-4">
                {/* כרטיסי נתונים */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                    {METRICS.map((m, i) => {
                        const Icon = m.icon;
                        return (
                            <motion.div
                                key={m.label}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.4, delay: i * 0.1 }}
                                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow px-8 py-10 flex flex-col items-center justify-center text-center"
                            >
                                <div className="w-14 h-14 rounded-full bg-teal-50 flex items-center justify-center mb-5 ring-1 ring-teal-100">
                                    <Icon className="w-7 h-7 text-teal-600" />
                                </div>
                                <div className="text-4xl font-black text-slate-900 leading-none mb-2 tabular-nums">
                                    {m.value}
                                </div>
                                <div className="text-sm font-medium text-slate-500">
                                    {m.label}
                                </div>
                            </motion.div>
                        );
                    })}
                </div>

                {/* רצועת ניווט — שתי רשימות נפתחות */}
                <div className="mt-10 bg-white rounded-2xl border border-slate-200/80 shadow-sm px-5 md:px-7 py-4 flex flex-col sm:flex-row items-center justify-center gap-6 max-w-4xl mx-auto">
                    {/* אינדקס עסקים */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                type="button"
                                className="flex items-center gap-2 text-slate-800 font-bold hover:text-teal-700 transition-colors outline-none"
                            >
                                <BookOpen className="w-5 h-5 text-teal-600" />
                                <span>אינדקס עסקים</span>
                                <ChevronDown className="w-4 h-4 text-slate-500" />
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-56">
                            <DropdownMenuItem asChild>
                                <Link to="/Alephon">אלפון עסקים (A-B-C)</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                                <Link to="/all-categories">כל הקטגוריות</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                                <Link to="/SiteIndex">מפת אתר</Link>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>

                    {/* כל העסקים והצטרפות לפרסום */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                type="button"
                                className="group flex items-center gap-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-full pr-6 pl-4 py-3 transition-all shadow-md hover:shadow-lg outline-none"
                            >
                                <ChevronDown className="w-4 h-4 text-slate-300 group-hover:text-white transition-colors" />
                                <span>כל העסקים והצטרפות לפרסום</span>
                                <Building2 className="w-5 h-5 text-teal-300" />
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start" className="w-60">
                            <DropdownMenuItem asChild>
                                <Link to="/Search">כל העסקים</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                                <Link to="/Dashboard">הצטרפות ופרסום עסק</Link>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
        </section>
    );
}