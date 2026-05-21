/**
 * SeoLocalContent
 * תוכן SEO ייחודי לדפי /:businessSlug/:categorySlug/:citySlug
 * משמש רק את BusinessSeoPage — לא נטען בדף עסק רגיל /b/:slug
 *
 * מטרה: לתת לכל שילוב עסק×קטגוריה×עיר תוכן ייחודי
 * שגוגל יוכל לאנדקס אותו כדף נפרד (לא duplicate content).
 */
import React, { useState } from 'react';
import { MapPin, ChevronDown, CheckCircle2, Building2 } from 'lucide-react';
import { CITY_NEIGHBORHOODS } from '@/lib/businessLocationUtils';

function FaqItem({ question, answer }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
            <button
                onClick={() => setOpen(!open)}
                className="w-full text-right p-4 flex justify-between items-center hover:bg-slate-50 transition-colors"
            >
                <span className="font-bold text-slate-900">{question}</span>
                <ChevronDown className={`w-5 h-5 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
                <div className="px-4 pb-4 text-slate-700 leading-relaxed border-t border-slate-100 pt-3">
                    {answer}
                </div>
            )}
        </div>
    );
}

export default function SeoLocalContent({ business, category, city }) {
    if (!business || !category || !city) return null;

    const neighborhoods = CITY_NEIGHBORHOODS[city] || [];
    const businessName = business.name;
    const phone = business.phone_numbers?.[0]?.number || '';

    // פסקה ייחודית לפי עסק+קטגוריה+עיר
    const introParagraph = `מחפשים שירותי ${category} ב${city}? ${businessName} מציעה לתושבי ${city} והסביבה שירותי ${category} מקצועיים, אמינים ואיכותיים. ${business.description || ''}`;

    // יתרונות ייחודיים למיקום
    const benefits = [
        `שירות ${category} מקומי לתושבי ${city}`,
        `נגישות מלאה לכל אזור ${city}${neighborhoods.length > 0 ? ' והשכונות הסביבה' : ''}`,
        `ניסיון מוכח בשירות לקהילת ${city}`,
        `${phone ? 'זמינות גבוהה וזמני תגובה מהירים' : 'יחס אישי וחם לכל לקוח'}`,
    ];

    // FAQ ייחודי לקטגוריה+עיר
    const faqs = [
        {
            question: `איך אפשר ליצור קשר עם ${businessName} ב${city}?`,
            answer: phone
                ? `ניתן ליצור קשר עם ${businessName} בטלפון ${phone}, או דרך טופס יצירת הקשר באתר. השירות זמין לכל תושבי ${city} והאזור.`
                : `ניתן ליצור קשר עם ${businessName} דרך טופס יצירת הקשר בעמוד זה. אנחנו זמינים לכל תושבי ${city} והאזור.`,
        },
        {
            question: `האם ${businessName} נותן שירותי ${category} בכל ${city}?`,
            answer: neighborhoods.length > 0
                ? `כן. ${businessName} נותן שירותי ${category} בכל אזור ${city}, כולל השכונות: ${neighborhoods.slice(0, 8).join(', ')}${neighborhoods.length > 8 ? ' ועוד' : ''}.`
                : `כן. ${businessName} נותן שירותי ${category} בכל אזור ${city} והסביבה.`,
        },
        {
            question: `למה כדאי לבחור ב-${businessName} עבור ${category} ב${city}?`,
            answer: `${businessName} מתמחה ב${category} ומכיר היטב את צרכי הקהילה ב${city}. השירות מותאם אישית לכל לקוח, עם דגש על מקצועיות, אמינות ושירות חם ואישי.`,
        },
    ];

    return (
        <div className="container mx-auto px-4 py-12">
            <div className="max-w-4xl mx-auto space-y-10">

                {/* פסקת פתיחה ייחודית */}
                <section className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                    <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                        <Building2 className="w-6 h-6 text-teal-600" />
                        {category} ב{city} - {businessName}
                    </h2>
                    <p className="text-lg text-slate-700 leading-relaxed">
                        {introParagraph}
                    </p>
                </section>

                {/* יתרונות */}
                <section className="bg-gradient-to-br from-teal-50 to-blue-50 rounded-3xl p-6 md:p-8 border border-teal-100">
                    <h2 className="text-2xl font-bold text-slate-900 mb-6">
                        למה לבחור ב-{businessName} עבור {category} ב{city}?
                    </h2>
                    <ul className="space-y-3">
                        {benefits.map((b, i) => (
                            <li key={i} className="flex items-start gap-3 text-slate-700">
                                <CheckCircle2 className="w-5 h-5 text-teal-600 flex-shrink-0 mt-0.5" />
                                <span className="text-base">{b}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* שכונות באותה עיר */}
                {neighborhoods.length > 0 && (
                    <section className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                            <MapPin className="w-6 h-6 text-teal-600" />
                            אזורי שירות ב{city}
                        </h2>
                        <p className="text-slate-700 mb-4">
                            {businessName} נותן שירותי {category} בכל השכונות והאזורים ב{city}:
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {neighborhoods.map((n, i) => (
                                <span key={i} className="bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg text-sm font-medium">
                                    {n}
                                </span>
                            ))}
                        </div>
                    </section>
                )}

                {/* FAQ ייחודי */}
                <section>
                    <h2 className="text-2xl font-bold text-slate-900 mb-6">
                        שאלות נפוצות על {category} ב{city}
                    </h2>
                    <div className="space-y-3">
                        {faqs.map((f, i) => (
                            <FaqItem key={i} question={f.question} answer={f.answer} />
                        ))}
                    </div>

                    {/* JSON-LD FAQ schema */}
                    <script
                        type="application/ld+json"
                        dangerouslySetInnerHTML={{
                            __html: JSON.stringify({
                                "@context": "https://schema.org",
                                "@type": "FAQPage",
                                "mainEntity": faqs.map(f => ({
                                    "@type": "Question",
                                    "name": f.question,
                                    "acceptedAnswer": { "@type": "Answer", "text": f.answer }
                                }))
                            })
                        }}
                    />
                </section>
            </div>
        </div>
    );
}