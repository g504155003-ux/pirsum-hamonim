import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/**
 * כותרת מקטע — הכותרת מימין, כפתור "לכל..." משמאל.
 * סמנטי: <h2> לכותרת, <Link> לקישור — תקין ל-SEO.
 */
export default function SectionHeader({ title, to, buttonText, id }) {
    return (
        <div className="flex items-center justify-between gap-3 mb-5 md:mb-6">
            <h2 id={id} className="text-xl md:text-3xl font-black text-slate-900 tracking-tight">
                {title}
            </h2>
            {to && buttonText && (
                <Link
                    to={to}
                    className="group inline-flex items-center gap-1.5 text-teal-600 hover:text-teal-700 font-bold text-sm md:text-base whitespace-nowrap shrink-0"
                >
                    {buttonText}
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                </Link>
            )}
        </div>
    );
}