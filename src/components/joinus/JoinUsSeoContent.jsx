/**
 * JoinUsSeoContent
 * תוכן SEO ייחודי לדפי /JoinUs?category=X&city=Y
 * מטרה: לתת לכל שילוב קטגוריה×עיר תוכן ייחודי לעמוד הצטרפות לעסקים חדשים.
 */
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ChevronDown, MapPin, Sparkles, TrendingUp, Users, Target } from 'lucide-react';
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

export default function JoinUsSeoContent({ category, city }) {
    if (!category || !city) return null;

    const parentCity = NEIGHBORHOOD_TO_CITY[city];
    const isNeighborhood = !!parentCity;
    const isNationwide = city === 'ארצי';
    // תווית מיקום מלאה - כשמדובר בשכונה, נציג גם את עיר-האם (חשוב ל-SEO ולהבנת המשתמש)
    const fullLocation = isNeighborhood ? `${city}, ${parentCity}` : city;
    const locationLabel = isNationwide ? 'בכל הארץ' : `ב${fullLocation}`;

    // ערים/שכונות סמוכות לקישור פנימי
    const relatedLocations = isNeighborhood
        ? (CITY_NEIGHBORHOODS[parentCity] || []).filter(n => n !== city).slice(0, 6)
        : MAIN_CITIES.filter(c => c !== city && c !== 'ארצי').slice(0, 6);

    // יתרונות ייחודיים
    const localBenefits = [
        {
            icon: Target,
            title: `חשיפה ממוקדת לתושבי ${city}`,
            text: `הלקוחות שמחפשים ${category} ${locationLabel} יראו את העסק שלך ראשון - בגוגל ובאתר.`,
        },
        {
            icon: Users,
            title: `קהילה מקומית של ${city}`,
            text: isNeighborhood
                ? `הגעה לתושבי ${city} וכל ${parentCity} - בדיוק האנשים שמחפשים עסק בקרבת מקום.`
                : `הגעה לתושבי ${city} והאזור - לקוחות מהקהילה החרדית שמחפשים שירותים מקומיים.`,
        },
        {
            icon: TrendingUp,
            title: `קידום אורגני בגוגל ל"${category} ב${city}"`,
            text: `דף ייחודי שמקודם בגוגל לחיפושי "${category} ${locationLabel}" - חשיפה חינם לטווח ארוך.`,
        },
        {
            icon: Sparkles,
            title: `התבלטות בקטגוריית ${category}`,
            text: `מעט מתחרים? הזדמנות מצוינת להיות מהראשונים. הרבה מתחרים? תיק עבודות מקצועי יבדל אותך.`,
        },
    ];

    // FAQ ייחודי
    const faqs = [
        {
            question: `כמה עולה לפרסם עסק ${category} ${locationLabel}?`,
            answer: `פרסום עסק בתחום ${category} ${locationLabel} עולה רק ₪19 לחודש (₪228 לשנה במקום ₪558). 200 העסקים הראשונים מקבלים 2 חודשים ראשונים בחינם. ניתן לבטל בכל עת ללא התחייבות.`,
        },
        {
            question: `כמה זמן לוקח לפרסם עסק ${category} ${isNeighborhood ? `ב${city}` : `ב${city}`}?`,
            answer: `התהליך מהיר ופשוט - תוך פחות מ-10 דקות העסק שלך יפורסם באתר. ממלאים פרטים בסיסיים, מעלים תמונות (אופציונלי), בוחרים את האזורים בהם אתם נותנים שירות (כולל ${city}${isNeighborhood ? ` ו${parentCity}` : ''}), ומפרסמים. גוגל יתחיל לאנדקס את הדף תוך מספר ימים.`,
        },
        {
            question: `איך הפרסום ב"פרסום המונים" מקדם עסק ${category} ${locationLabel}?`,
            answer: `הפלטפורמה יוצרת לעסק שלך דף ייחודי בכל שילוב של ${category} × עיר/שכונה בהם אתם פועלים. כל דף מקודם בגוגל לחיפושים ספציפיים כמו "${category} ${city}", "${category} בקרבת מקום" ועוד. בנוסף, העסק מופיע ברשימות הקטגוריה, באינדקס העסקים, ובדיוורי המייל החודשיים לאלפי נמענים מהקהילה.`,
        },
        {
            question: `האם הפלטפורמה מתאימה לעסק חדש בתחום ${category}?`,
            answer: `בהחלט. למעשה, פלטפורמת "פרסום המונים" מצוינת במיוחד לעסקים חדשים שצריכים חשיפה ראשונית. תקבלו דף עסק מקצועי גם ללא אתר, יכולת לאסוף המלצות מלקוחות, חשיפה לאלפי לקוחות פוטנציאליים ${isNeighborhood ? `ב${parentCity} וב${city}` : `ב${city} והאזור`}, וזאת בעלות מינימלית.`,
        },
        {
            question: isNeighborhood
                ? `האם הפרסום ב${city} מגיע גם לתושבי ${parentCity}?`
                : `איפה עוד יראו את העסק שלי מלבד ${city}?`,
            answer: isNeighborhood
                ? `כן! כשרושמים עסק ב${city}, הוא יופיע גם בחיפושים של תושבי ${parentCity} כולה. ניתן גם לבחור להופיע בשכונות נוספות של ${parentCity}: ${(CITY_NEIGHBORHOODS[parentCity] || []).filter(n => n !== city).slice(0, 4).join(', ')} - וכך להגדיל משמעותית את החשיפה.`
                : `ניתן לבחור לפרסם את העסק בכמה ערים ושכונות במקביל. תושבים מערים סמוכות כמו ${MAIN_CITIES.filter(c => c !== city && c !== 'ארצי').slice(0, 4).join(', ')} גם הם יוכלו למצוא אתכם. בנוסף, הדיוור החודשי במייל מגיע לכל הנמענים הרשומים.`,
        },
    ];

    return (
        <section className="container mx-auto px-4 max-w-5xl space-y-12">

            {/* פסקת פתיחה ייחודית */}
            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                <h2 className="text-2xl md:text-3xl font-black text-slate-900 mb-4">
                    פרסום עסקי {category} {locationLabel} - הפלטפורמה המובילה לקהילה
                </h2>
                <p className="text-lg text-slate-700 leading-relaxed mb-3">
                    מחפשים דרך לפרסם עסק <strong>{category}</strong> <strong>{locationLabel}</strong> ולהגיע לקהל לקוחות מהקהילה החרדית?
                    "פרסום המונים" היא הפלטפורמה המובילה לפרסום עסקים בקרב הציבור החרדי
                    {isNeighborhood ? ` ב${parentCity}, ובפרט בשכונת ${city}` : ` ב${city} והאזור`}.
                </p>
                <p className="text-slate-600 leading-relaxed">
                    אצלנו תקבלו דף עסק מקצועי וייחודי לתחום {category} {locationLabel}, חשיפה לאלפי לקוחות פוטנציאליים בכל חודש,
                    יכולת לאסוף המלצות אמיתיות, וקידום אורגני בגוגל בחיפושים רלוונטיים - והכל בעלות נמוכה במיוחד של ₪19 לחודש בלבד.
                </p>
            </div>

            {/* יתרונות מקומיים */}
            <div>
                <h2 className="text-2xl md:text-3xl font-black text-slate-900 text-center mb-8">
                    למה לפרסם עסק {category} דווקא {locationLabel}?
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {localBenefits.map((b, i) => {
                        const Icon = b.icon;
                        return (
                            <div key={i} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
                                <div className="flex items-start gap-4">
                                    <div className="bg-teal-50 p-3 rounded-xl flex-shrink-0">
                                        <Icon className="w-6 h-6 text-teal-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-slate-900 text-base mb-2">{b.title}</h3>
                                        <p className="text-slate-600 text-sm leading-relaxed">{b.text}</p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* קישורי SEO פנימיים - ערים/שכונות סמוכות */}
            {relatedLocations.length > 0 && (
                <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                    <h2 className="text-xl md:text-2xl font-black text-slate-900 mb-4 flex items-center gap-2">
                        <MapPin className="w-5 h-5 text-teal-600" />
                        {isNeighborhood
                            ? `פרסום ${category} בשכונות נוספות של ${parentCity}`
                            : `פרסום ${category} בערים נוספות`}
                    </h2>
                    <p className="text-slate-600 mb-4">
                        העסק שלך פעיל גם במקומות נוספים? ניתן לפרסם אותו גם ב:
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {relatedLocations.map((loc, i) => (
                            <Link
                                key={i}
                                to={`/JoinUs/${encodeURIComponent(category.replace(/\s+/g, '-'))}/${encodeURIComponent(loc.replace(/\s+/g, '-'))}`}
                                className="bg-teal-50 hover:bg-teal-100 text-teal-700 hover:text-teal-800 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border border-teal-100"
                            >
                                {category} ב{loc}
                            </Link>
                        ))}
                    </div>
                </div>
            )}

            {/* FAQ */}
            <div>
                <h2 className="text-2xl md:text-3xl font-black text-slate-900 text-center mb-8">
                    שאלות נפוצות על פרסום עסק {category} {locationLabel}
                </h2>
                <div className="space-y-3 max-w-3xl mx-auto">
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
            </div>
        </section>
    );
}