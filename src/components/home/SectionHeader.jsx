import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/**
 * כותרת מקטע — הכותרת וכתובית הסבר מימין, כפתור "לכל..." משמאל.
 * סמנטי: <h2> לכותרת, <Link> לקישור — תקין ל-SEO.
 */
export default function SectionHeader({ title, subtitle, to, buttonText, id }) {
    return (
        <div className="flex items-end justify-between gap-3 mb-4 md:mb-5">
            <div className="min-w-0">
                <h2 id={id} className="text-xl md:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                    {title}
                </h2>
                {subtitle && (
                    <p className="text-slate-500 text-sm md:text-base mt-1 md:mt-1.5 leading-relaxed">
                        {subtitle}
                    </p>
                )}
            </div>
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