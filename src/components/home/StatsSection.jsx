import React from 'react';
import { motion } from 'framer-motion';
import { Users, Star, Building2, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';

const StatCard = ({ icon: Icon, value, label, delay, to }) => {
    const card = (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay }}
            className={`bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center text-center transition-all ${to ? 'hover:shadow-md hover:-translate-y-1 cursor-pointer' : ''}`}
        >
            <div className="w-12 h-12 bg-teal-50 rounded-full flex items-center justify-center text-teal-600 mb-4">
                <Icon className="w-6 h-6" />
            </div>
            <div className="text-3xl font-black text-slate-900 mb-1">{value}</div>
            <div className="text-slate-500 font-medium">{label}</div>
        </motion.div>
    );
    return to ? <Link to={to}>{card}</Link> : card;
};

export default function StatsSection({ businessCount, reviewCount, categoryCount, hideBusinessCount = false }) {
    return (
        <section className="py-16 bg-white relative overflow-hidden">
            <div className="container mx-auto px-4 relative z-10">
                <div className={`grid grid-cols-2 ${hideBusinessCount ? 'md:grid-cols-3' : 'md:grid-cols-4'} gap-6`}>
                    {!hideBusinessCount && (
                        <StatCard icon={Building2} value={businessCount || "100+"} label="עסקים פעילים" delay={0} />
                    )}
                    <StatCard icon={Star} value={reviewCount || "500+"} label="המלצות מאומתות" delay={0.1} to="/AllReviews" />
                    <StatCard icon={TrendingUp} value={categoryCount || "20+"} label="תחומים וקטגוריות" delay={0.2} />
                    <StatCard icon={Users} value="24/6" label="זמינות בקהילה" delay={0.3} />
                </div>
            </div>
        </section>
    );
}