import React from 'react';
import BusinessCard from '@/components/BusinessCard';
import SectionHeader from './SectionHeader';

/**
 * מקטע עסקים מדורג בעמוד הבית — כותרת + עד `limit` כרטיסי עסקים.
 * מוסתר כשאין פריטים (למעט מצב טעינה — אז מציג שלד).
 */
export default function RankedSection({ id, title, subtitle, to, buttonText, icon, iconClassName, items, limit = 6, user, recommendationCounts = {}, onCategoryClick, isLoading, rotatePromo = false }) {
    if (!isLoading && (!items || items.length === 0)) return null;
    const shown = (items || []).slice(0, limit);

    return (
        <section aria-labelledby={id} className="container mx-auto px-4">
            <SectionHeader id={id} title={title} subtitle={subtitle} to={to} buttonText={buttonText} icon={icon} iconClassName={iconClassName} />
            {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
                    {Array.from({ length: limit }).map((_, i) => (
                        <div key={i} className="h-56 rounded-2xl bg-white border border-slate-100 shadow-sm animate-pulse" />
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
                    {shown.map(business => (
                        <BusinessCard
                            key={business.id}
                            business={business}
                            recommendationCount={recommendationCounts[business.id] || 0}
                            user={user}
                            onCategoryClick={onCategoryClick}
                            rotatePromo={rotatePromo}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}