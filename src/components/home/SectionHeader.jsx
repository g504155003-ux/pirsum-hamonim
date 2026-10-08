import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * כותרת מקטע — כותרת עם אייקון וכתובית הסבר מימין, כפתור "לכל..." משמאל.
 * סמנטי: <h2> לכותרת, <Link> לקישור — תקין ל-SEO.
 * האייקון מופיע מימין לכותרת (תחילת השורה ב-RTL).
 */
export default function SectionHeader({ title, subtitle, to, buttonText, id, icon: Icon, iconClassName }) {
    return (
        <div className="flex items-end justify-between gap-3 mb-4 md:mb-5">
            <div className="min-w-0">
                <h2
                    id={id}
                    className="inline-flex items-center gap-2 md:gap-2.5 text-xl md:text-3xl font-black text-slate-900 tracking-tight leading-tight"
                >
                    {Icon && (
                        <Icon className={cn('w-5 h-5 md:w-6 md:h-6 flex-shrink-0', iconClassName)} />
                    )}
                    <span>{title}</span>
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