/**
 * CategoryCitySeoContent
 * תוכן SEO ייחודי לדפי /c/:slug (קטגוריה × עיר)
 * מטרה: לתת לכל שילוב קטגוריה×עיר תוכן ייחודי כדי שגוגל יאנדקס אותו כדף נפרד.
 */
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ChevronDown, CheckCircle2, Building2, ArrowLeftRight } from 'lucide-react';
import { CITY_NEIGHBORHOODS, MAIN_CITIES, NEIGHBORHOOD_TO_CITY } from '@/lib/businessLocationUtils';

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

function makeCategoryCitySlug(category, city) {
    return `${category}-${city}`.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
}

export default function CategoryCitySeoContent({ category, city, businessCount = 0, extraFaqItems = [] }) {
    if (!category || !city) return null;

    const parentCity = NEIGHBORHOOD_TO_CITY[city];
    const neighborhoods = CITY_NEIGHBORHOODS[city] || [];
    const isNationwide = city === 'ארצי';
    // תווית מיקום מלאה - כשמדובר בשכונה, נציג גם את עיר-האם
    const fullLocation = parentCity ? `${city}, ${parentCity}` : city;

    // ערים סמוכות (Internal Linking) - אם זו שכונה, נקח שכונות אחרות באותה עיר; אחרת ערים אחרות
    const relatedLocations = parentCity
        ? (CITY_NEIGHBORHOODS[parentCity] || []).filter(n => n !== city).slice(0, 8)
        : MAIN_CITIES.filter(c => c !== city && c !== 'ארצי').slice(0, 8);

    // פסקה ייחודית - כוללת תמיד גם את עיר-האם אם מדובר בשכונה (חשוב לחיפוש בגוגל)
    const introParagraph = isNationwide
        ? `מחפשים שירותי ${category} בכל הארץ? כאן תמצאו את כל העסקים המומלצים בתחום ${category} שנותנים שירות ארצי - מצפון לדרום. כל העסקים נבדקו ואושרו לקהילה החרדית.`
        : parentCity
            ? `מחפשים שירותי ${category} ב${city}, ${parentCity}? באתר "פרסום המונים" תמצאו רשימה מסודרת של עסקים מומלצים בתחום ${category} שפועלים בשכונת ${city} ובכל ${parentCity}. כל העסקים מותאמים לקהילה החרדית, עם המלצות, פרטי קשר וסקירה מלאה.`
            : `מחפשים שירותי ${category} ב${city}? באתר "פרסום המונים" תמצאו את כל בעלי המקצוע והעסקים בתחום ${category} שפועלים ב${city} והסביבה. כל העסקים מאושרים, מומלצים ומותאמים לציבור החרדי.`;

    // יתרונות
    const benefits = [
        `${businessCount > 0 ? `${businessCount} עסקים מומלצים` : 'עסקים נבחרים'} בתחום ${category} ב${fullLocation}`,
        `שירות מקומי לתושבי ${parentCity || city}${neighborhoods.length > 0 ? ' וכל השכונות' : ''}`,
        `המלצות אמיתיות מלקוחות מהקהילה`,
        `יצירת קשר ישירה עם העסקים - טלפון, וואטסאפ ומייל`,
        `כל העסקים מאושרים ומותאמים לציבור החרדי`,
    ];

    // FAQ ייחודי
    const faqs = [
        {
            question: `איך מוצאים ${category} מומלץ ב${city}?`,
            answer: `באתר "פרסום המונים" תוכלו לראות את כל העסקים בתחום ${category} ב${parentCity || city}${parentCity ? ` כולל שכונת ${city}` : ''}. לכל עסק יש דף מפורט עם פרטי קשר, תיאור השירותים, המלצות לקוחות ותמונות. ניתן לסנן לפי שכונה, לקרוא ביקורות ולפנות ישירות לבעל העסק.`,
        },
        {
            question: `כמה עסקים בתחום ${category} יש ב${city}?`,
            answer: businessCount > 0
                ? `כרגע רשומים אצלנו ${businessCount} עסקים בתחום ${category} ב${city}. הרשימה מתעדכנת באופן שוטף ככל שעסקים נוספים מצטרפים לפלטפורמה. ניתן לראות את כולם בעמוד זה.`
                : `כרגע אין עסקים רשומים בתחום ${category} ב${city}. אם יש לך עסק בתחום זה - זו ההזדמנות המושלמת להיות הראשון! ההרשמה חינמית והחשיפה גבוהה.`,
        },
        {
            question: `האם השירותים ב${city} מותאמים לציבור החרדי?`,
            answer: `כן. כל העסקים ב"פרסום המונים" נבדקו ומותאמים לציבור החרדי - כולל סטנדרטים של צניעות, כשרות (במקרים הרלוונטיים) ושמירה על אופי הקהילה. ב${city} השירותים ניתנים על ידי בעלי מקצוע מהקהילה שמכירים את הצרכים המיוחדים.`,
        },
        {
            question: parentCity
                ? `איפה למצוא שירותי ${category} ב${parentCity} מחוץ לשכונת ${city}?`
                : neighborhoods.length > 0
                    ? `באילו שכונות ב${city} ניתן למצוא שירותי ${category}?`
                    : `איפה למצוא שירותי ${category} בערים אחרות?`,
            answer: parentCity
                ? `אם אינכם מוצאים את העסק המתאים ב${city}, ניתן לחפש גם בשכונות נוספות של ${parentCity}: ${(CITY_NEIGHBORHOODS[parentCity] || []).filter(n => n !== city).slice(0, 6).join(', ')}. רבים מהעסקים נותנים שירות בכל ${parentCity}.`
                : neighborhoods.length > 0
                    ? `${city} מחולקת למספר שכונות בהן ניתן למצוא שירותי ${category}: ${neighborhoods.slice(0, 8).join(', ')}${neighborhoods.length > 8 ? ' ועוד' : ''}. בכל שכונה יש עסקים מקומיים שזמינים לתושבים.`
                    : `ניתן למצוא שירותי ${category} גם בערים נוספות כמו ${MAIN_CITIES.filter(c => c !== city && c !== 'ארצי').slice(0, 5).join(', ')}. כל עיר באתר יש לה דף ייעודי עם רשימת העסקים הזמינים בה.`,
        },
        {
            question: `איך מצטרפים כעסק לפרסום ${category} ב${city}?`,
            answer: `בעלי עסקים בתחום ${category} ב${city} מוזמנים להירשם בחינם לפלטפורמה. ההרשמה מהירה, ההצטרפות חינמית ל-2 חודשים הראשונים (200 הראשונים), ולאחר מכן רק ₪19 לחודש ללא התחייבות. תקבלו דף עסק מקצועי, חשיפה לאלפי לקוחות פוטנציאליים, וקידום אורגני בגוגל.`,
        },
    ];

    return (
        <div className="container mx-auto px-4 py-12">
            <div className="max-w-4xl mx-auto space-y-10">

                {/* פסקת פתיחה ייחודית */}
                <section className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                    <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                        <Building2 className="w-6 h-6 text-teal-600" />
                        על שירותי {category} ב{fullLocation}
                    </h2>
                    <p className="text-lg text-slate-700 leading-relaxed">
                        {introParagraph}
                    </p>
                </section>

                {/* יתרונות */}
                <section className="bg-gradient-to-br from-teal-50 to-blue-50 rounded-3xl p-6 md:p-8 border border-teal-100">
                    <h2 className="text-2xl font-bold text-slate-900 mb-6">
                        למה לחפש {category} ב{fullLocation} דרך "פרסום המונים"?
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
                            שכונות ב{city} עם {category}
                        </h2>
                        <p className="text-slate-700 mb-4">
                            ב{city} ישנן מספר שכונות בהן פועלים עסקים בתחום {category}:
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {neighborhoods.map((n, i) => (
                                <Link
                                    key={i}
                                    to={`/c/${encodeURIComponent(makeCategoryCitySlug(category, n))}`}
                                    className="bg-slate-100 hover:bg-teal-100 text-slate-700 hover:text-teal-800 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                                >
                                    {category} ב{n}
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                {/* ערים סמוכות (Internal Linking) */}
                {relatedLocations.length > 0 && (
                    <section className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                            <ArrowLeftRight className="w-6 h-6 text-teal-600" />
                            {parentCity ? `שכונות נוספות ב${parentCity} עם ${category}` : `${category} בערים נוספות`}
                        </h2>
                        <p className="text-slate-700 mb-4">
                            לא מצאתם את מה שחיפשתם? נסו לחפש {category} גם במיקומים נוספים:
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {relatedLocations.map((loc, i) => (
                                <Link
                                    key={i}
                                    to={`/c/${encodeURIComponent(makeCategoryCitySlug(category, loc))}`}
                                    className="bg-teal-50 hover:bg-teal-100 text-teal-700 hover:text-teal-800 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border border-teal-100"
                                >
                                    {category} ב{loc}
                                </Link>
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
                        {[...faqs, ...extraFaqItems].map((f, i) => (
                            <FaqItem key={i} question={f.question} answer={f.answer} />
                        ))}
                    </div>

                    {/* JSON-LD FAQ schema — סכימה אחת בלבד, כוללת את כל ה-FAQ */}
                    <script
                        type="application/ld+json"
                        dangerouslySetInnerHTML={{
                            __html: JSON.stringify({
                                "@context": "https://schema.org",
                                "@type": "FAQPage",
                                "mainEntity": [...faqs, ...extraFaqItems].map(f => ({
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