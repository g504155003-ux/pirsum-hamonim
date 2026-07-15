/**
 * SeoLocalContent
 * תוכן SEO עשיר וייחודי לדפי /:businessSlug/:categorySlug/:citySlug
 * משמש רק את BusinessSeoPage — לא נטען בדף עסק רגיל /b/:slug
 *
 * מטרה: לתת לכל שילוב עסק×קטגוריה×עיר תוכן ייחודי ועשיר
 * שגוגל יוכל לאנדקס אותו כדף נפרד (לא duplicate content).
 */
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ChevronDown, CheckCircle2, Building2, Lightbulb, Users } from 'lucide-react';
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

export default function SeoLocalContent({ business, category, city }) {
    if (!business || !category || !city) return null;

    const neighborhoods = CITY_NEIGHBORHOODS[city] || [];
    const parentCity = NEIGHBORHOOD_TO_CITY[city];
    const isNeighborhood = !!parentCity;
    const fullLocation = parentCity ? `${city}, ${parentCity}` : city;

    const businessName = business.name;
    const phone = business.phone_numbers?.[0]?.number || '';
    const keywords = business.keywords || [];
    const businessDesc = business.description || '';

    // ערים/שכונות סמוכות — משתנה לפי המיקום
    const nearbyLocations = isNeighborhood
        ? (CITY_NEIGHBORHOODS[parentCity] || []).filter(n => n !== city).slice(0, 6)
        : MAIN_CITIES.filter(c => c !== city && c !== 'ארצי').slice(0, 6);

    // פסקת פתיחה עשירה — משלבת נתונים ייחודיים
    const neighborhoodText = neighborhoods.length > 0
        ? ` תושבי השכונות ${neighborhoods.slice(0, 5).join(', ')}${neighborhoods.length > 5 ? ' ועוד' : ''} יכולים ליהנות משירות מהיר ונגיש.`
        : '';
    const keywordText = keywords.length > 0
        ? ` ${businessName} מתמחה בתחומים: ${keywords.slice(0, 5).join(', ')}.`
        : '';
    const introParagraph = `מחפשים ${category} אמין ומקצועי ב${fullLocation}? ${businessName} היא בחירה מצוינת לתושבי ${fullLocation} והסביבה המחפשים שירותי ${category} ברמה גבוהה.${keywordText}${neighborhoodText} ${businessDesc ? businessDesc.substring(0, 120) : ''}`;

    // יתרונות — מגוונים ומשתנים
    const benefits = [
        `שירות ${category} מקצועי ואמין המותאם לתושבי ${fullLocation}`,
        `נגישות גבוהה בכל אזור ${fullLocation}${neighborhoods.length > 0 ? ` — כולל ${neighborhoods.length} שכונות בעיר` : ''}`,
        phone ? 'זמינות טלפונית וזמני תגובה מהירים' : 'יחס אישי וחם לכל לקוח',
        `ניסיון מוכח בשירות לקהילת ${isNeighborhood ? parentCity : city}`,
    ];

    // טיפים — סעיף חדש
    const tips = [
        `בדקו שהעסק מציע בדיוק את השירות שאתם צריכים בתחום ${category}`,
        `השוו בין מספר בעלי מקצוע ב${fullLocation} לפני קבלת החלטה`,
        `בקשו המלצות מלקוחות קודמים באזור ${isNeighborhood ? parentCity : city}`,
        `ודאו שמחיר השירות תואם את המקובל בשוק המקומי ב${fullLocation}`,
    ];

    // FAQ — 5 שאלות עם תשובות מפורטות ומגוונות
    const faqs = [
        {
            question: `איך יוצרים קשר עם ${businessName} ב${fullLocation}?`,
            answer: phone
                ? `ניתן ליצור קשר עם ${businessName} בטלפון ${phone}, או דרך טופס יצירת הקשר באתר. השירות זמין לכל תושבי ${fullLocation} והאזור. מומלץ ליצור קשר בשעות הפעילות לקבלת מענה מהיר ויעיל.`
                : `ניתן ליצור קשר עם ${businessName} דרך טופס יצירת הקשר בעמוד זה. אנחנו זמינים לכל תושבי ${fullLocation} והאזור, ונשמח לספק מידע נוסף על שירותי ${category}.`,
        },
        {
            question: `האם ${businessName} נותן שירותי ${category} בכל ${fullLocation}?`,
            answer: neighborhoods.length > 0
                ? `כן. ${businessName} נותן שירותי ${category} בכל אזור ${fullLocation}, כולל השכונות: ${neighborhoods.slice(0, 8).join(', ')}${neighborhoods.length > 8 ? ' ועוד' : ''}. השירות ניתן גם בשכונות נוספות ב${parentCity || city}.`
                : `כן. ${businessName} נותן שירותי ${category} בכל אזור ${fullLocation} והסביבה. ניתן לתאם שירות גם ביישובים הסמוכים ל${city}.`,
        },
        {
            question: `למה כדאי לבחור ב-${businessName} עבור ${category} ב${fullLocation}?`,
            answer: `${businessName} מתמחה ב${category} ומכיר היטב את צרכי הקהילה ב${fullLocation}. השירות מותאם אישית לכל לקוח, עם דגש על מקצועיות, אמינות ושירות חם ואישי. תושבי ${fullLocation} יכולים ליהנות מניסיון רב ומהכרות עמוקה עם האזור והקהילה.`,
        },
        {
            question: `מה כדאי לדעת לפני בחירת שירותי ${category} ב${fullLocation}?`,
            answer: `לפני בחירת שירותי ${category} ב${fullLocation}, כדאי לבדוק את ניסיון בעל המקצוע, לקרוא המלצות מלקוחות קודמים באזור, ולוודא שהמחיר מותאם למקובל בשוק המקומי. חשוב גם לברר האם השירות זמין בשכונה שלכם ומהם זמני הפעילות. ב"פרסום המונים" תוכלו למצוא את כל המידע הדרוש במקום אחד.`,
        },
        {
            question: `האם יש עסקים נוספים בתחום ${category} ב${fullLocation}?`,
            answer: `ב"פרסום המונים" תוכלו למצוא עסקים נוספים בתחום ${category} ב${fullLocation} ובערים הסמוכות. מומלץ להשוות בין מספר עסקים, לקרוא המלצות ולבחור את העסק שהכי מתאים לצרכים שלכם. כל העסקים בפלטפורמה מאושרים ומותאמים לציבור החרדי. תוכלו לראות את הרשימה המלאה בדף ${category} ב${fullLocation}.`,
        },
    ];

    return (
        <div className="container mx-auto px-4 py-12">
            <div className="max-w-4xl mx-auto space-y-10">

                {/* פסקת פתיחה עשירה */}
                <section className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                    <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                        <Building2 className="w-6 h-6 text-teal-600" />
                        {category} ב{fullLocation} - {businessName}
                    </h2>
                    <p className="text-lg text-slate-700 leading-relaxed">
                        {introParagraph}
                    </p>
                </section>

                {/* יתרונות */}
                <section className="bg-gradient-to-br from-teal-50 to-blue-50 rounded-3xl p-6 md:p-8 border border-teal-100">
                    <h2 className="text-2xl font-bold text-slate-900 mb-6">
                        למה לבחור ב-{businessName} עבור {category} ב{fullLocation}?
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

                {/* שכונות באותה עיר — עם קישורים לדפי קטגוריה×שכונה */}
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
                                <Link
                                    key={i}
                                    to={`/c/${encodeURIComponent(makeCategoryCitySlug(category, n))}`}
                                    className="bg-slate-100 hover:bg-teal-100 text-slate-700 hover:text-teal-800 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                                >
                                    {n}
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                {/* ערים סמוכות — עם קישורים פנימיים */}
                {nearbyLocations.length > 0 && (
                    <section className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                            <Users className="w-6 h-6 text-teal-600" />
                            {isNeighborhood ? `שכונות נוספות ב${parentCity}` : `${category} בערים סמוכות`}
                        </h2>
                        <p className="text-slate-700 mb-4">
                            {isNeighborhood
                                ? `לא מצאתם את השכונה שלכם? ${businessName} נותן שירות גם בשכונות נוספות:`
                                : `מחפשים ${category} גם בערים אחרות? הנה ערים נוספות בהן פועלים עסקים מומלצים:`}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {nearbyLocations.map((loc, i) => (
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

                {/* טיפים לבחירת שירות */}
                <section className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl p-6 md:p-8 border border-amber-100">
                    <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                        <Lightbulb className="w-6 h-6 text-amber-500" />
                        טיפים לבחירת {category} ב{fullLocation}
                    </h2>
                    <ul className="space-y-3">
                        {tips.map((t, i) => (
                            <li key={i} className="flex items-start gap-3 text-slate-700">
                                <span className="bg-amber-400 text-white w-6 h-6 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0">
                                    {i + 1}
                                </span>
                                <span className="text-base">{t}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* FAQ — 5 שאלות */}
                <section>
                    <h2 className="text-2xl font-bold text-slate-900 mb-6">
                        שאלות נפוצות על {category} ב{fullLocation}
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