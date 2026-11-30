import React from 'react';
import { Link } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { businessCover } from '@/lib/topicCovers';

// כרטיס עסק בודד בקרוסלת ה-Hero.
// - מציג את התמונה הראשית בלבד (ללא החלפה).
// - מתחת לתמונה: שם העסק.
// - מתחת לשם: ימין = תיאור (עד 4 מילים + "..."), שמאל = מיקום אחד (+ "…" אם יש עוד).
export default function HeroCarouselCard({ business }) {
    const primaryImage = businessCover(business);

    // תיאור — עד 4 מילים ראשונות
    const truncateDescription = (text) => {
        if (!text) return '';
        const words = text.trim().split(/\s+/);
        if (words.length <= 4) return words.join(' ');
        return words.slice(0, 4).join(' ') + '...';
    };

    // מיקום — ראשון בלבד, "…" אם יש עוד
    const locationDisplay = (() => {
        const locs = (business.locations || []).filter(Boolean);
        if (locs.length === 0) {
            const firstAddr = (business.addresses || []).find(a => a?.city)?.city;
            return firstAddr || '';
        }
        if (locs.length === 1) return locs[0];
        return `${locs[0]} …`;
    })();

    const businessUrl = createBusinessUrl(business.id, business.name);
    const description = truncateDescription(business.description);

    return (
        <Link
            to={businessUrl}
            className="block bg-white rounded-xl sm:rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1 group"
        >
            {/* תמונה ראשית בלבד */}
            <div className="relative w-full h-36 sm:h-48 bg-slate-100 overflow-hidden">
                {primaryImage ? (
                    <img
                        src={primaryImage}
                        alt={business.name}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
                        <Building2 className="w-12 h-12 text-slate-300" />
                    </div>
                )}
            </div>

            {/* טקסט */}
            <div className="p-1.5 sm:p-4">
                <h3 className="font-bold text-slate-900 text-xs sm:text-lg truncate text-center group-hover:text-teal-600 transition-colors">
                    {business.name}
                </h3>
                <div className="mt-1 sm:mt-2 flex items-start justify-between gap-1 sm:gap-2 text-[10px] sm:text-sm">
                    {/* תיאור (ימין ב-RTL) */}
                    <div className="text-slate-600 line-clamp-1 min-w-0 flex-1 text-right hidden sm:block">
                        {description}
                    </div>
                    {/* מיקום (שמאל ב-RTL) */}
                    <div className="text-teal-700 font-semibold whitespace-nowrap text-center sm:text-left truncate w-full sm:w-auto">
                        {locationDisplay}
                    </div>
                </div>
            </div>
        </Link>
    );
}