import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft } from 'lucide-react';

export default function BusinessJoinTicker() {
    return (
        <div className="bg-slate-900 text-white overflow-hidden relative h-10 flex items-center">
            <div className="absolute top-0 left-0 w-20 h-full bg-gradient-to-r from-slate-900 to-transparent z-10"></div>
            <div className="absolute top-0 right-0 w-20 h-full bg-gradient-to-l from-slate-900 to-transparent z-10"></div>
            
            <div className="animate-marquee whitespace-nowrap flex items-center gap-8 text-sm font-medium">
                <span className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-teal-500"></span>
                    בעל עסק? הצטרף לקהילת העסקים המובילה וקבל חשיפה לאלפי לקוחות! 
                    <Link to={createPageUrl("Dashboard")} className="text-teal-400 hover:text-teal-300 font-bold underline flex items-center gap-1">
                        הצטרף עכשיו <ArrowLeft className="w-3 h-3" />
                    </Link>
                </span>
                <span className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-orange-400"></span>
                    פרסום המונים - הכוח של הקהילה בידיים שלך
                </span>
                <span className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                    100 העסקים הראשונים מקבלים הטבות בלעדיות!
                </span>
                
                {/* Repeat for seamless loop */}
                <span className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-teal-500"></span>
                    בעל עסק? הצטרף לקהילת העסקים המובילה וקבל חשיפה לאלפי לקוחות! 
                    <Link to={createPageUrl("Dashboard")} className="text-teal-400 hover:text-teal-300 font-bold underline flex items-center gap-1">
                        הצטרף עכשיו <ArrowLeft className="w-3 h-3" />
                    </Link>
                </span>
                <span className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-orange-400"></span>
                    פרסום המונים - הכוח של הקהילה בידיים שלך
                </span>
                <span className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                    100 העסקים הראשונים מקבלים הטבות בלעדיות!
                </span>
            </div>

            <style>{`
                @keyframes marquee {
                    0% { transform: translateX(0); }
                    100% { transform: translateX(50%); }
                }
                .animate-marquee {
                    animation: marquee 20s linear infinite;
                    min-width: 200%;
                }
                @media (max-width: 768px) {
                    .animate-marquee {
                        animation-duration: 15s;
                    }
                }
            `}</style>
        </div>
    );
}