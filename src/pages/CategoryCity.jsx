import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Building2, MapPin, Tag, ChevronLeft, Plus, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { NEIGHBORHOOD_TO_CITY, CITY_NEIGHBORHOODS, MAIN_CITIES, businessMatchesCategoryCity, businessExplicitlyMatchesCategoryCity } from '@/lib/businessLocationUtils';
import BusinessCard from '@/components/BusinessCard';
import { sortBusinessesImagesFirst } from '@/lib/promotionUtils';
import CategoryCitySeoContent from '@/components/category/CategoryCitySeoContent';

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



export default function CategoryCity() {
    // Support both new clean URL /c/:slug and legacy ?category=&city= params
    const pathParts = window.location.pathname.split('/');
    const slugFromPath = pathParts[1] === 'c' ? decodeURIComponent(pathParts[2] || '') : null;
    const params = new URLSearchParams(window.location.search);
    const slug = slugFromPath || params.get('slug');
    const categoryParam = params.get('category');
    const cityParam = params.get('city');

    const [pageData, setPageData] = useState(null);
    const [businesses, setBusinesses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);

    useEffect(() => {
        // כתובות ישנות /CategoryCity?category=..&city=.. → הכתובת הנקייה /c/:slug (מניעת כפילויות באינדקס)
        if (!slugFromPath && categoryParam && cityParam && !params.get('slug')) {
            const cleanSlug = `${categoryParam}-${cityParam}`.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
            if (cleanSlug) {
                window.location.replace(`/c/${encodeURIComponent(cleanSlug)}`);
                return;
            }
        }
        const load = async () => {
            setIsLoading(true);
            try {
                // Parse slug to extract category and city
                let category = categoryParam;
                let city = cityParam;

                if (slug && !category && !city) {
                    // Decode slug: category-city format
                    // CRITICAL: Use known cities/neighborhoods to split correctly
                    // (both categories AND cities can contain hyphens, e.g. "מאפרת-כלות-וערב" / "תל-אביב")
                    const decoded = decodeURIComponent(slug);
                    const allCities = [
                        ...MAIN_CITIES,
                        ...Object.keys(CITY_NEIGHBORHOODS),
                        ...Object.values(CITY_NEIGHBORHOODS).flat(),
                    ];
                    // Try matching the longest known city/neighborhood at the end of the slug
                    const sortedCities = [...new Set(allCities)].sort((a, b) => b.length - a.length);
                    for (const knownCity of sortedCities) {
                        const citySlug = knownCity.replace(/\s+/g, '-');
                        if (decoded.endsWith('-' + citySlug)) {
                            city = knownCity;
                            const categorySlug = decoded.slice(0, decoded.length - citySlug.length - 1);
                            category = categorySlug.replace(/-/g, ' ');
                            break;
                        }
                    }
                    // Fallback to old behavior if no city matched
                    if (!city) {
                        const parts = decoded.split('-');
                        if (parts.length >= 2) {
                            city = parts[parts.length - 1];
                            category = parts.slice(0, -1).join(' ');
                        }
                    }
                }

                if (!category || !city) {
                    setNotFound(true);
                    setIsLoading(false);
                    return;
                }

                // Try to find a customized page in DB
                const slugToSearch = slug || (category && city ? `${category}-${city}`.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '') : null);
                let pages = slugToSearch ? await base44.entities.CategoryCityPage.filter({ slug: slugToSearch }) : [];
                let page = pages && pages.length > 0 ? pages[0] : null;

                // If not found, create a dynamic page object
                if (!page) {
                    page = {
                        category,
                        city,
                        slug: slugToSearch || `${category}-${city}`,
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

                // Canonical URL — always point to the clean /c/:slug path
                const canonicalSlug = page.slug;
                const canonicalUrl = `https://pirsum-hamonim.com/c/${encodeURIComponent(canonicalSlug)}`;
                let canonicalTag = document.querySelector('link[rel="canonical"]');
                if (!canonicalTag) {
                    canonicalTag = document.createElement('link');
                    canonicalTag.rel = 'canonical';
                    document.head.appendChild(canonicalTag);
                }
                canonicalTag.href = canonicalUrl;

                // Fetch businesses
                const allBusinesses = await base44.entities.Business.filter({ is_active: true });

                // Use shared logic — same as CategoryCityLinks menu
                const filtered = allBusinesses.filter(b => businessMatchesCategoryCity(b, page.category, page.city));
                setBusinesses(sortBusinessesImagesFirst(filtered));

                // robots: מאנדקסים רק דף שיש בו לפחות עסק אחד שמוגדר במפורש בעיר/שכונה (אותו כלל כמו ב-sitemap).
                // דף ריק / דף שרק יורש עסקים מעיר-האם או "ארצי" נשאר זמין לגולשים, אך לא נכנס לאינדקס.
                const hasRealContent = allBusinesses.some(b => businessExplicitlyMatchesCategoryCity(b, page.category, page.city));
                let robotsTag = document.querySelector('meta[name="robots"]');
                if (!robotsTag) { robotsTag = document.createElement('meta'); robotsTag.setAttribute('name', 'robots'); document.head.appendChild(robotsTag); }
                robotsTag.content = hasRealContent ? 'index, follow' : 'noindex, follow';

            } catch (err) {
                console.error(err);
                setNotFound(true);
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, [slug, categoryParam, cityParam]);

    const parentCity = pageData ? NEIGHBORHOOD_TO_CITY[pageData.city] : null;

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
                                    to={`/c/${encodeURIComponent(`${pageData.category}-${parentCity}`.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, ''))}`}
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
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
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

                {/* תוכן SEO ייחודי לקטגוריה×עיר */}
                <CategoryCitySeoContent
                    category={pageData.category}
                    city={pageData.city}
                    businessCount={businesses.length}
                    extraFaqItems={pageData.faq_items || []}
                />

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
                            <div className="flex flex-wrap justify-center gap-3 md:justify-start">
                                <Link to={`/JoinUs/${encodeURIComponent(pageData.category.replace(/\s+/g, '-'))}/${encodeURIComponent((parentCity || pageData.city).replace(/\s+/g, '-'))}`}>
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


            </div>
        </div>
    );
}