import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, LayoutTemplate, ArrowLeft, Wrench, BellRing, ShoppingCart } from 'lucide-react';
import SectionHeader from './SectionHeader';

/**
 * מקטע "הכלים שלנו" — מעצב המיילים, עריכת דפי נחיתה, התראות ליומן והשוואת מחירי מזון.
 */
export default function ToolsSection() {
    const tools = [
        {
            id: 'email-designer',
            title: 'מעצב המיילים',
            desc: 'בנו ועצבו מיילים מקצועיים בקלות — תבניות מוכנות, עריכה חזותית ושליחה ישירות ללקוחות שלכם.',
            to: '/EmailDesignerHome',
            icon: Mail,
            accent: 'from-teal-500 to-teal-700',
        },
        {
            id: 'landing-editor',
            title: 'עריכת דפי נחיתה',
            desc: 'ערכו דפי נחיתה אישיים ומעוצבים לעסק שלכם — גם אם עדיין אין לכם עסק רשום, תוכלו להתחיל לעצב.',
            to: '/Dashboard',
            icon: LayoutTemplate,
            accent: 'from-slate-700 to-slate-900',
        },
        {
            id: 'tzintuk-calendar',
            title: 'התראות יומן גוגל לטלפון הכשר',
            desc: 'צינתוק אוטומטי לכל פגישה ביומן — הקראת שם האירוע והשעה, ישירות לטלפון הכשר, בלי אפליקציה ובלי אינטרנט.',
            to: '/TzintukCalendar',
            icon: BellRing,
            accent: 'from-amber-500 to-orange-600',
            badge: 'חדש',
        },
        {
            id: 'price-comparison',
            title: 'השוואת מחירי רשתות המזון',
            desc: 'מחירים ומבצעים עדכניים מרשתות המזון הגדולות ומאות סניפים, כולל השוואה מלאה למחירי משנת יוסף — חפשו מוצר, ראו איפה הוא הכי זול, בנו רשימת קניות וגלו באיזו רשת הסל שלכם יוצא הכי משתלם.',
            to: '/PriceComparisonGuide',
            icon: ShoppingCart,
            accent: 'from-emerald-500 to-teal-700',
            badge: 'חדש',
        },
    ];

    return (
        <section aria-labelledby="tools-heading" className="container mx-auto px-4">
            <SectionHeader id="tools-heading" title="הכלים שלנו" subtitle="כלים חינמיים לעסקים ולמשפחות: עיצוב מיילים, דפי נחיתה, התראות ליומן והשוואת מחירי מזון" icon={Wrench} iconClassName="text-teal-600" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
                {tools.map(t => {
                    const Icon = t.icon;
                    return (
                        <Link
                            key={t.id}
                            to={t.to}
                            className="group relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-5 md:p-7 shadow-sm hover:shadow-xl transition-all hover:-translate-y-1"
                        >
                            <div className="flex items-start gap-4">
                                <div className={`flex-shrink-0 w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-gradient-to-br ${t.accent} flex items-center justify-center shadow-lg text-white group-hover:scale-110 transition-transform`}>
                                    <Icon className="w-6 h-6" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                        <h3 className="text-lg md:text-xl font-black text-slate-900">{t.title}</h3>
                                        {t.badge && (
                                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                                                {t.badge}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-slate-500 text-sm md:text-base leading-relaxed">{t.desc}</p>
                                </div>
                                <ArrowLeft className="w-5 h-5 text-slate-300 group-hover:text-teal-600 group-hover:-translate-x-1 transition-all flex-shrink-0 mt-1" />
                            </div>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}