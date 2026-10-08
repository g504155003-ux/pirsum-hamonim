import React from 'react';
import { motion } from 'framer-motion';
import { Users, TrendingUp, Star } from 'lucide-react';
import CategoryCityLinks from '@/components/home/CategoryCityLinks';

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

                {/* רצועת ניווט — אינדקס עסקים (עסק • תג • עיר) וכל העסקים (תגית • עיר • שכונה) */}
                <CategoryCityLinks />
            </div>
        </section>
    );
}