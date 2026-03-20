import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Building2, MapPin, Tag, ChevronLeft, Star, Phone, Globe, Plus, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { NEIGHBORHOOD_TO_CITY, businessMatchesCategoryCity } from '@/lib/businessLocationUtils';

function BusinessCard({ business }) {
    const mainImage = (business.image_urls || [])[0];
    const phone = (business.phone_numbers || [])[0]?.number;
    return (
        <Link to={createBusinessUrl(business.id, business.name)} className="block group">
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5">
                <div className="h-32 bg-slate-50 overflow-hidden">
                    {mainImage ? (
                        <img src={mainImage} alt={business.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center">
                            <Building2 className="w-8 h-8 text-slate-300" />
                        </div>
                    )}
                </div>
                <div className="p-4">
                    <h3 className="font-bold text-slate-900 text-sm mb-1 line-clamp-1">{business.name}</h3>
                    {business.description && (
                        <p className="text-xs text-slate-500 line-clamp-2 mb-2">{business.description}</p>
                    )}
                    <div className="flex items-center gap-2 flex-wrap">
                        {business.main_category && (
                            <Badge variant="secondary" className="text-xs">{business.main_category}</Badge>
                        )}
                        {phone && (
                            <span className="text-xs text-teal-600 flex items-center gap-1">
                                <Phone className="w-3 h-3" />{phone}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </Link>
    );
}

function FaqItem({ question, answer }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="border border-slate-100 rounded-xl overflow-hidden">
            <button
                onClick={() => setOpen(!open)}
                className="w-full flex items-center justify-between p-4 text-right bg-white hover:bg-slate-50 transition-colors"
            >
                <span className="font-medium text-slate-800 text-sm">{question}</span>
                {open ? <ChevronUp className="w-4 h-4 text-slate-400 flex-shrink-0 mr-2" /> : <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0 mr-2" />}
            </button>
            {open && (
                <div className="px-4 pb-4 text-sm text-slate-600 leading-relaxed bg-slate-50">
                    {answer}
                </div>
            )}
        </div>
    );
}

// מציאת עיר האם לשכונה
const CITY_NEIGHBORHOODS_REVERSE = {
    'מאה שערים':'ירושלים','גאולה':'ירושלים','בית ישראל':'ירושלים','הבוכרים':'ירושלים','מקור ברוך':'ירושלים','סנהדריה':'ירושלים','סנהדריה מורחבת':'ירושלים','רוממה':'ירושלים','הר נוף':'ירושלים','רמת שלמה':'ירושלים','שמואל הנביא':'ירושלים','בית וגן':'ירושלים','נווה יעקב':'ירושלים','קריית בעלז':'ירושלים','קריית צאנז ירושלים':'ירושלים','גבעת שאול':'ירושלים','רמת אשכול':'ירושלים','מעלות דפנה':'ירושלים','גבעת המבתר':'ירושלים','רמות':'ירושלים','קריית משה ירושלים':'ירושלים','קריית מטרסדורף':'ירושלים',
    'רמת אלחנן':'בני ברק','קריית הרצוג':'בני ברק','פרדס כץ':'בני ברק','שיכון ו':'בני ברק','שיכון ג':'בני ברק','קריית ויז\'ניץ':'בני ברק','קריית נדבורנה':'בני ברק',
    'רמת בית שמש א':'בית שמש','רמת בית שמש ב':'בית שמש','רמת בית שמש ג':'בית שמש','רמת בית שמש ד':'בית שמש','רמת בית שמש ה':'בית שמש','חפציבה':'בית שמש','הקריה החרדית':'בית שמש',
    'קריית ספר':'מודיעין עילית','ברכפלד':'מודיעין עילית','אחוזת ברכפלד':'מודיעין עילית',
    'גבעה A':'ביתר עילית','גבעה B':'ביתר עילית','גבעה C':'ביתר עילית','גבעה D':'ביתר עילית',
    'מרכז העיר אלעד':'אלעד','נוף איילון':'אלעד','שער העיר':'אלעד',
    'רכסים מרכז':'רכסים','שכונת הפרחים':'רכסים',
    'עמנואל מרכז':'עמנואל','נווה אורנים':'עמנואל',
    'טלז סטון מרכז':'קריית יערים',
    'תפרח מרכז':'תפרח',
    'רובע ג':'אשדוד','רובע ז':'אשדוד','רובע ח':'אשדוד','רובע יג':'אשדוד',
    'הדר גנים':'פתח תקווה','עמישב':'פתח תקווה',
    'קריית צאנז נתניה':'נתניה','רמת אפרים':'נתניה','קריית נורדאו':'נתניה',
    'הדר חיפה':'חיפה','נווה שאנן חיפה':'חיפה',
    'קריית חב"ד צפת':'צפת','כנען':'צפת',
    'קריית שמואל טבריה':'טבריה',
    'נווה שרון':'נתיבות','נווה נוי':'נתיבות',
    'שפירא':'אופקים','מישור הגפן':'אופקים',
    'ברנע':'אשקלון',
    'כרמי גת':'קריית גת',
    'קריית משה רחובות':'רחובות',
    'קריית האמנים':'רמלה','שכונת גני דן':'רמלה',
    'רמת אשכול לוד':'לוד','גני איילון':'לוד',
    'קריית רבין':'בית שאן',
    'רננים':'ערד','חלמיש':'ערד',
    'הפרחים חריש':'חריש','אבני חן':'חריש',
    'גבעת זאב מרכז':'גבעת זאב','אגוז':'גבעת זאב',
    'קריית שמואל קריית מלאכי':'קריית מלאכי',
    'קריית יוסף':'קריית שמונה',
    'גבעת אולגה':'חדרה',
    'קריית שרת רעננה':'רעננה',
    'שכונת עליה':'כפר סבא',
    'נווה ישראל':'הרצליה',
    'נווה שאנן תל אביב':'תל אביב - יפו','יד אליהו':'תל אביב - יפו',
    'רמת הנשיא':'בת ים',
    'קריית שרת חולון':'חולון',
    'רמת אליהו':'ראשון לציון',
    'שכונת הבילויים':'רמת גן',
    'גבעת רמב"ם':'גבעתיים',
    'נווה אשר':'פרדס חנה',
    'שכונת מול היקב':'זכרון יעקב',
    'גלי כרמל':'טירת כרמל',
    'עין שרה':'נהריה',
    'עפולה עילית':'עפולה',
    'הר יונה':'נצרת עילית',
    'שכונת השחר':'דימונה',
    'שכונת האחוזה':'שדרות',
    'שחמון':'אילת',
    'גני מודיעין מרכז':'גני מודיעין',
    'כוכב יעקב מרכז':'כוכב יעקב',
    'כפר חב"ד א':'כפר חב"ד','כפר חב"ד ב':'כפר חב"ד',
    'יד בנימין מרכז':'יד בנימין',
    'מירון מרכז':'מירון',
    'עמוקה מרכז':'עמוקה',
    'יסוד המעלה מרכז':'יסוד המעלה',
    'יבנאל המושבה':'יבנאל',
};

export default function CategoryCity() {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get('slug');
    const categoryParam = params.get('category');
    const cityParam = params.get('city');

    const [pageData, setPageData] = useState(null);
    const [businesses, setBusinesses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);

    useEffect(() => {
        const load = async () => {
            setIsLoading(true);
            try {
                // Parse slug to extract category and city
                let category = categoryParam;
                let city = cityParam;

                if (slug && !category && !city) {
                    // Decode slug: category-city format
                    const decoded = decodeURIComponent(slug);
                    const parts = decoded.split('-');
                    if (parts.length >= 2) {
                        city = parts[parts.length - 1];
                        category = parts.slice(0, -1).join('-');
                    }
                }

                if (!category || !city) {
                    setNotFound(true);
                    setIsLoading(false);
                    return;
                }

                // Try to find a customized page in DB
                let pages = await base44.entities.CategoryCityPage.filter({ slug });
                let page = pages && pages.length > 0 ? pages[0] : null;

                // If not found, create a dynamic page object
                if (!page) {
                    page = {
                        category,
                        city,
                        slug: slug || `${category}-${city}`,
                        h1_title: `${category} ב${city}`,
                        meta_title: `${category} ב${city} | פרסום המונים`,
                        meta_description: `עסקים בתחום ${category} ב${city}. מצאו שירותים וביקורות של עסקים חרדיים בקהילה.`,
                    };
                }

                setPageData(page);

                // SEO
                document.title = page.meta_title || `${page.category} ב${page.city} | פרסום המונים`;
                const setMeta = (name, content, prop = false) => {
                    const attr = prop ? 'property' : 'name';
                    let tag = document.querySelector(`meta[${attr}="${name}"]`);
                    if (!tag) { tag = document.createElement('meta'); tag.setAttribute(attr, name); document.head.appendChild(tag); }
                    tag.content = content;
                };
                setMeta('description', page.meta_description || '');
                setMeta('og:title', page.meta_title || '', true);
                setMeta('og:description', page.meta_description || '', true);

                // Fetch businesses
                const allBusinesses = await base44.entities.Business.filter({ is_active: true });

                // Build expanded location set for the requested city/neighborhood
                // If city is a neighborhood → also match its parent city
                // If city is a main city → also match all its neighborhoods
                const CITY_NEIGHBORHOODS = {
                    'ירושלים': ['מאה שערים','גאולה','בית ישראל','הבוכרים','מקור ברוך','סנהדריה','סנהדריה מורחבת','רוממה','הר נוף','רמת שלמה','שמואל הנביא','בית וגן','נווה יעקב','קריית בעלז','קריית צאנז ירושלים','גבעת שאול','רמת אשכול','מעלות דפנה','גבעת המבתר','רמות','קריית משה ירושלים','קריית מטרסדורף'],
                    'בני ברק': ['רמת אלחנן','קריית הרצוג','פרדס כץ','שיכון ו','שיכון ג',"קריית ויז'ניץ",'קריית נדבורנה'],
                    'בית שמש': ['רמת בית שמש א','רמת בית שמש ב','רמת בית שמש ג','רמת בית שמש ד','רמת בית שמש ה','חפציבה','הקריה החרדית'],
                    'מודיעין עילית': ['קריית ספר','ברכפלד','אחוזת ברכפלד'],
                    'ביתר עילית': ['גבעה A','גבעה B','גבעה C','גבעה D'],
                    'אלעד': ['מרכז העיר אלעד','נוף איילון','שער העיר'],
                    'רכסים': ['רכסים מרכז','שכונת הפרחים'],
                    'עמנואל': ['עמנואל מרכז','נווה אורנים'],
                    'קריית יערים': ['טלז סטון מרכז'],
                    'תפרח': ['תפרח מרכז'],
                    'אשדוד': ['רובע ג','רובע ז','רובע ח','רובע יג'],
                    'פתח תקווה': ['הדר גנים','עמישב'],
                    'נתניה': ['קריית צאנז נתניה','רמת אפרים','קריית נורדאו'],
                    'חיפה': ['הדר חיפה','נווה שאנן חיפה'],
                    'צפת': ['קריית חב"ד צפת','כנען'],
                    'טבריה': ['קריית שמואל טבריה'],
                    'נתיבות': ['נווה שרון','נווה נוי'],
                    'אופקים': ['שפירא','מישור הגפן'],
                    'אשקלון': ['ברנע'],
                    'קריית גת': ['כרמי גת'],
                    'רחובות': ['קריית משה רחובות'],
                    'רמלה': ['קריית האמנים','שכונת גני דן'],
                    'לוד': ['רמת אשכול לוד','גני איילון'],
                    'בית שאן': ['קריית רבין'],
                    'ערד': ['רננים','חלמיש'],
                    'חריש': ['הפרחים חריש','אבני חן'],
                    'גבעת זאב': ['גבעת זאב מרכז','אגוז'],
                    'קריית מלאכי': ['קריית שמואל קריית מלאכי'],
                    'קריית שמונה': ['קריית יוסף'],
                    'חדרה': ['גבעת אולגה'],
                    'רעננה': ['קריית שרת רעננה'],
                    'כפר סבא': ['שכונת עליה'],
                    'הרצליה': ['נווה ישראל'],
                    'תל אביב - יפו': ['נווה שאנן תל אביב','יד אליהו'],
                    'בת ים': ['רמת הנשיא'],
                    'חולון': ['קריית שרת חולון'],
                    'ראשון לציון': ['רמת אליהו'],
                    'רמת גן': ['שכונת הבילויים'],
                    'גבעתיים': ['גבעת רמב"ם'],
                    'פרדס חנה': ['נווה אשר'],
                    'זכרון יעקב': ['שכונת מול היקב'],
                    'טירת כרמל': ['גלי כרמל'],
                    'נהריה': ['עין שרה'],
                    'עפולה': ['עפולה עילית'],
                    'נצרת עילית': ['הר יונה'],
                    'דימונה': ['שכונת השחר'],
                    'שדרות': ['שכונת האחוזה'],
                    'אילת': ['שחמון'],
                    'כפר חב"ד': ['כפר חב"ד א','כפר חב"ד ב'],
                    'יבנאל': ['יבנאל המושבה'],
                };

                // Build the set of all matching locations for this page city
                const matchingLocations = new Set([page.city]);
                // If city is a main city, add its neighborhoods
                if (CITY_NEIGHBORHOODS[page.city]) {
                    CITY_NEIGHBORHOODS[page.city].forEach(n => matchingLocations.add(n));
                }
                // If city is a neighborhood, add its parent city
                const parentOfCity = CITY_NEIGHBORHOODS_REVERSE[page.city];
                if (parentOfCity) {
                    matchingLocations.add(parentOfCity);
                }

                const filtered = allBusinesses.filter(b => {
                    const hasCategory = (b.categories || []).includes(page.category) || b.main_category === page.category;
                    const trimmedLocations = (b.locations || []).map(l => l?.trim());
                    const trimmedAddressCities = (b.addresses || []).map(a => a.city?.trim()).filter(Boolean);
                    const allBizLocations = [...trimmedLocations, ...trimmedAddressCities];
                    // Business is "ארצי" if: has no locations, or has explicit "ארצי" in locations
                    const isNationwide = allBizLocations.length === 0 || allBizLocations.includes('ארצי');
                    const hasCity = page.city === 'ארצי'
                        ? true
                        : isNationwide || allBizLocations.some(l => matchingLocations.has(l));
                    return hasCategory && hasCity;
                });
                setBusinesses(filtered);

            } catch (err) {
                console.error(err);
                setNotFound(true);
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, [slug, categoryParam, cityParam]);

    const parentCity = pageData ? CITY_NEIGHBORHOODS_REVERSE[pageData.city] : null;

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-50 py-12" dir="rtl">
                <div className="container mx-auto px-4 max-w-5xl space-y-6">
                    <Skeleton className="h-12 w-2/3" />
                    <Skeleton className="h-6 w-1/2" />
                    <Skeleton className="h-40 w-full rounded-2xl" />
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-48 rounded-2xl" />)}
                    </div>
                </div>
            </div>
        );
    }

    if (notFound || !pageData) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center" dir="rtl">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-slate-800 mb-4">העמוד לא נמצא</h1>
                    <Link to={createPageUrl("Home")}><Button>חזרה לדף הבית</Button></Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50" dir="rtl">
            {/* Hero */}
            <div className="bg-gradient-to-b from-slate-900 to-slate-800 text-white py-14 md:py-20">
                <div className="container mx-auto px-4 max-w-5xl">
                    <div className="flex items-center gap-2 text-slate-400 text-sm mb-4 flex-wrap">
                        <Link to={createPageUrl("Home")} className="hover:text-white transition-colors">דף הבית</Link>
                        <ChevronLeft className="w-4 h-4" />
                        <span className="text-slate-300">{pageData.category}</span>
                        {parentCity && (
                            <>
                                <ChevronLeft className="w-4 h-4" />
                                <Link
                                    to={`${createPageUrl("CategoryCity")}?category=${encodeURIComponent(pageData.category)}&city=${encodeURIComponent(parentCity)}`}
                                    className="text-slate-300 hover:text-white transition-colors"
                                >
                                    {parentCity}
                                </Link>
                            </>
                        )}
                        <ChevronLeft className="w-4 h-4" />
                        <span className="text-white">{pageData.city}</span>
                    </div>
                    <div className="flex items-center gap-3 mb-4 flex-wrap">
                        <Badge className="bg-teal-600 text-white border-0 text-sm px-3 py-1">
                            <Tag className="w-3 h-3 ml-1" />{pageData.category}
                        </Badge>
                        {parentCity && (
                            <Badge className="bg-slate-600 text-white border-0 text-sm px-3 py-1">
                                <MapPin className="w-3 h-3 ml-1" />{parentCity}
                            </Badge>
                        )}
                        <Badge className="bg-slate-700 text-white border-0 text-sm px-3 py-1">
                            <MapPin className="w-3 h-3 ml-1" />{pageData.city}
                        </Badge>
                        <Badge className="bg-amber-600 text-white border-0 text-sm px-3 py-1">
                            מותאם לציבור החרדי ✡
                        </Badge>
                    </div>
                    <h1 className="text-3xl md:text-5xl font-black mb-4 leading-tight">
                        {parentCity
                            ? `${pageData.category} ב${parentCity} בשכונת ${pageData.city}`
                            : (pageData.h1_title || `${pageData.category} ב${pageData.city}`)
                        }
                    </h1>
                    {pageData.intro_paragraph && (
                        <p className="text-slate-300 text-base md:text-lg leading-relaxed max-w-3xl">{pageData.intro_paragraph}</p>
                    )}
                    <div className="mt-6 flex items-center gap-2 text-teal-400 text-sm font-medium">
                        <Building2 className="w-4 h-4" />
                        {businesses.length > 0 ? `${businesses.length} עסקים בתחום זה` : 'היה הראשון בתחום זה!'}
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 max-w-5xl py-12 space-y-12">

                {/* Business List */}
                {businesses.length > 0 ? (
                    <section>
                        <h2 className="text-2xl font-bold text-slate-900 mb-6">
                            {pageData.category} ב{parentCity || pageData.city}{parentCity ? ` – שכונת ${pageData.city}` : ''}
                        </h2>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {businesses.map(b => <BusinessCard key={b.id} business={b} />)}
                        </div>
                    </section>
                ) : (
                    <section className="bg-white rounded-2xl p-8 text-center border border-slate-100">
                        <Building2 className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                        <h2 className="text-xl font-bold text-slate-800 mb-2">עדיין אין עסקים בתחום זה</h2>
                        <p className="text-slate-500 mb-6">היה הראשון לפרסם את העסק שלך ב{pageData.category} ב{parentCity || pageData.city}{parentCity ? ` – שכונת ${pageData.city}` : ''}</p>
                    </section>
                )}

                {/* Why section */}
                {pageData.why_section_title && (
                    <section className="bg-white rounded-2xl p-8 border border-slate-100 shadow-sm">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">{pageData.why_section_title}</h2>
                        <p className="text-slate-600 leading-relaxed">{pageData.why_section_text}</p>
                    </section>
                )}

                {/* Join CTA - tailored per category */}
                <section className="bg-gradient-to-br from-slate-900 to-teal-900 rounded-2xl p-8 text-white shadow-xl">
                    <div className="flex flex-col md:flex-row items-center gap-8">
                        <div className="flex-1 text-center md:text-right">
                            <div className="inline-flex items-center gap-2 bg-amber-400/20 border border-amber-400/30 rounded-full px-3 py-1 text-amber-300 text-xs font-bold mb-4">
                                🎁 200 הראשונים: 2 חודשים חינם!
                            </div>
                            <h2 className="text-2xl md:text-3xl font-black mb-3">
                                {pageData.business_join_headline || (businesses.length === 0 ? `היה הראשון ב${pageData.category} ב${parentCity || pageData.city}${parentCity ? ` – שכונת ${pageData.city}` : ''}!` : pageData.join_cta_text)}
                            </h2>
                            <p className="text-slate-300 mb-6 leading-relaxed">
                                {pageData.business_join_subtext || `הגע לאלפי לקוחות חרדיים שמחפשים בדיוק את השירות שלך ב${parentCity || pageData.city}${parentCity ? ` – שכונת ${pageData.city}` : ''}`}
                            </p>
                            {pageData.business_join_benefits && pageData.business_join_benefits.length > 0 && (
                                <ul className="space-y-2 mb-6 text-right">
                                    {pageData.business_join_benefits.map((benefit, i) => (
                                        <li key={i} className="flex items-center gap-2 text-sm text-teal-100">
                                            <span className="text-teal-400 font-bold flex-shrink-0">✓</span>
                                            {benefit}
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <div className="flex flex-wrap gap-3">
                                <Link to={`${createPageUrl("JoinUs")}?category=${encodeURIComponent(pageData.category)}&city=${encodeURIComponent(parentCity || pageData.city)}`}>
                                    <Button className="bg-teal-500 hover:bg-teal-400 text-white font-bold px-8 h-12 text-base shadow-md">
                                        <Plus className="w-5 h-5 ml-1" />
                                        הצטרף ב{parentCity || pageData.city}
                                    </Button>
                                </Link>
                            </div>
                        </div>
                        <div className="hidden md:flex flex-col items-center gap-4 bg-white/5 border border-white/10 rounded-xl p-6 min-w-48 text-center">
                            <div className="text-4xl font-black text-white">₪19</div>
                            <div className="text-slate-400 text-sm">לחודש</div>
                            <div className="w-full h-px bg-white/10" />
                            <div className="text-teal-300 text-xs font-bold">ללא התחייבות</div>
                        </div>
                    </div>
                </section>

                {/* FAQ */}
                {pageData.faq_items && pageData.faq_items.length > 0 && (
                    <section>
                        <h2 className="text-2xl font-bold text-slate-900 mb-6">שאלות נפוצות</h2>
                        <div className="space-y-3">
                            {pageData.faq_items.map((item, i) => (
                                <FaqItem key={i} question={item.question} answer={item.answer} />
                            ))}
                        </div>
                    </section>
                )}

                {/* Schema.org FAQ structured data */}
                {pageData.faq_items && pageData.faq_items.length > 0 && (
                    <script type="application/ld+json" dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            "@context": "https://schema.org",
                            "@type": "FAQPage",
                            "mainEntity": pageData.faq_items.map(item => ({
                                "@type": "Question",
                                "name": item.question,
                                "acceptedAnswer": { "@type": "Answer", "text": item.answer }
                            }))
                        })
                    }} />
                )}
            </div>
        </div>
    );
}