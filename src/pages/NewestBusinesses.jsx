import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useHomeData } from '@/hooks/useHomeData';
import BusinessCard from '@/components/BusinessCard';
import { base44 } from '@/api/base44Client';
import { differenceInDays } from 'date-fns';
import { Loader2 } from 'lucide-react';

export default function NewestBusinesses() {
    const { newest, recommendationCounts, isLoading } = useHomeData();
    const [user, setUser] = useState(null);

    useEffect(() => {
        base44.auth.me().then(setUser).catch(() => setUser(null));
    }, []);

    useEffect(() => {
        document.title = 'העסקים החדשים ביותר | פרסום המונים';
        let m = document.querySelector('meta[name="description"]');
        if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m); }
        m.content = 'עסקים שנוספו לאחרונה לקהילה — מהשבוע האחרון, מהחודש האחרון וכל העסקים, לפי סדר הרישום.';
    }, []);

    const now = new Date();
    const thisWeek = newest.filter(b => b.created_date && differenceInDays(now, new Date(b.created_date)) <= 7);
    const thisMonth = newest.filter(b => b.created_date && differenceInDays(now, new Date(b.created_date)) <= 30);

    const handleCategoryClick = (cat) => {
        if (typeof window !== 'undefined') {
            const slug = cat.trim().replace(/\s+/g, '-');
            window.location.href = `/category/${slug}`;
        }
    };

    const renderGroup = (title, items, id) => (
        <section aria-labelledby={id} className="mb-12">
            <h2 id={id} className="text-xl md:text-2xl font-black text-slate-900 mb-5 border-r-4 border-teal-500 pr-3">
                {title} <span className="text-slate-400 font-medium text-base">({items.length})</span>
            </h2>
            {items.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
                    {items.map(business => (
                        <BusinessCard
                            key={business.id}
                            business={business}
                            recommendationCount={recommendationCounts[business.id] || 0}
                            user={user}
                            onCategoryClick={handleCategoryClick}
                        />
                    ))}
                </div>
            ) : (
                <div className="text-center py-10 bg-white rounded-2xl border border-slate-100 text-slate-400">
                    אין עסקים חדשים בתקופה זו.
                </div>
            )}
        </section>
    );

    return (
        <div className="min-h-screen bg-[#F8F9FA]">
            <div className="bg-white border-b border-slate-100">
                <div className="container mx-auto px-4 py-8 md:py-10">
                    <nav className="text-xs text-slate-400 mb-2">
                        <Link to="/" className="hover:text-teal-600">עמוד הבית</Link>
                        <span className="mx-1">/</span>
                        <span className="text-slate-600">העסקים החדשים ביותר</span>
                    </nav>
                    <h1 className="text-2xl md:text-4xl font-black text-slate-900">העסקים החדשים ביותר</h1>
                    <p className="text-slate-500 mt-1">מסודרים לפי תאריך הרישום — מהחדש ביותר לישן</p>
                </div>
            </div>
            <div className="container mx-auto px-4 py-8 md:py-12">
                {isLoading ? (
                    <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>
                ) : (
                    <>
                        {renderGroup('השבוע האחרון', thisWeek, 'newest-week')}
                        {renderGroup('החודש האחרון', thisMonth, 'newest-month')}
                        {renderGroup('כל העסקים', newest, 'newest-all')}
                    </>
                )}
            </div>
        </div>
    );
}