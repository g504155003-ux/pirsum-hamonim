import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft } from 'lucide-react';

const ITEMS = [
    {
        color: 'bg-teal-500',
        text: 'בעל עסק? הצטרף לקהילת העסקים המובילה וקבל חשיפה לאלפי לקוחות!',
        link: true,
    },
    {
        color: 'bg-orange-400',
        text: 'פרסום המונים - הכוח של הקהילה בידיים שלך',
    },
    {
        color: 'bg-purple-500',
        text: '100 העסקים הראשונים מקבלים הטבות בלעדיות!',
    },
];

export default function BusinessJoinTicker() {
    return (
        <div
            className="bg-slate-900 text-white overflow-hidden relative h-10 flex items-center"
            aria-hidden="true"  /* hidden from screen readers — decorative only */
        >
            <div className="absolute top-0 left-0 w-20 h-full bg-gradient-to-r from-slate-900 to-transparent z-10 pointer-events-none" />
            <div className="absolute top-0 right-0 w-20 h-full bg-gradient-to-l from-slate-900 to-transparent z-10 pointer-events-none" />

            {/*
                CSS marquee: two identical copies of the list side-by-side (translateX from 0 → -50%).
                This is the standard SEO-safe way: exactly ONE set of items is readable in the DOM,
                the second copy is a visual duplicate added via CSS (::after pseudo / or here inline
                but wrapped in aria-hidden so crawlers see only one).
            */}
            <div className="flex items-center gap-8 text-sm font-medium animate-ticker whitespace-nowrap">
                {/* Visible copy — read by crawlers */}
                {ITEMS.map((item, i) => (
                    <span key={i} className="flex items-center gap-3 flex-shrink-0">
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${item.color}`} />
                        {item.text}
                        {item.link && (
                            <Link
                                to={createPageUrl('Dashboard')}
                                className="text-teal-400 hover:text-teal-300 font-bold underline flex items-center gap-1"
                                tabIndex={-1}
                            >
                                הצטרף עכשיו <ArrowLeft className="w-3 h-3" />
                            </Link>
                        )}
                    </span>
                ))}

                {/* Visual-only duplicate for seamless loop — hidden from crawlers */}
                <span aria-hidden="true" className="flex items-center gap-8 flex-shrink-0">
                    {ITEMS.map((item, i) => (
                        <span key={i} className="flex items-center gap-3 flex-shrink-0">
                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${item.color}`} />
                            {item.text}
                            {item.link && (
                                <span className="text-teal-400 font-bold flex items-center gap-1">
                                    הצטרף עכשיו <ArrowLeft className="w-3 h-3" />
                                </span>
                            )}
                        </span>
                    ))}
                </span>
            </div>

            <style>{`
                @keyframes ticker {
                    0%   { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                }
                .animate-ticker {
                    animation: ticker 22s linear infinite;
                    min-width: 200%;
                }
                @media (max-width: 768px) {
                    .animate-ticker { animation-duration: 16s; }
                }
            `}</style>
        </div>
    );
}