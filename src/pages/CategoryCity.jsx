import React, { useEffect, useState, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { publicPageQuery, usePublicHead } from '@/lib/publicPageSeo';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { Link, useLocation } from 'react-router-dom';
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



const cardFields = ['id','name','categories','main_category','locations','addresses','description',
    'image_urls','phone_numbers','payment_plan','temporary_image_expiry_date','temporary_image_hidden',
    'temporary_image_url','business_video_url'];
const locations = [...new Set([...MAIN_CITIES, ...Object.keys(CITY_NEIGHBORHOODS),
    ...Object.values(CITY_NEIGHBORHOODS).flat()])].sort((a,b) => b.length - a.length);

function parsePage(slug, category, city) {
    if (slug) {
        const known = locations.find(loc => slug.endsWith('-' + loc.replace(/\s+/g, '-')));
        const split = known ? slug.length - known.length - 1 : slug.lastIndexOf('-');
        if (split < 1) return null;
        category = slug.slice(0, split).replace(/-/g, ' ');
        city = known || slug.slice(split + 1);
    }
    if (!category || !city) return null;
    return { category, city, slug: slug || (category + '-' + city).replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '') };
}

async function categoryBusinesses(category) {
    // The SDK translates this predicate and projection to a server-side query.
    // Keep city matching shared with the menu, including national coverage.
    const query = { is_active: true, $or: [{ main_category: category }, { categories: { $in: [category] } }] };
    const records = new Map();
    const limit = 200;
    for (let skip = 0; ; skip += limit) {
        const rows = await base44.entities.Business.filter(query, '-created_date', limit, skip, cardFields);
        if (!Array.isArray(rows)) throw new Error('Invalid business result');
        const previous = records.size;
        for (const row of rows) records.set(row.id, row);
        if (rows.length < limit) return [...records.values()];
        if (records.size === previous) throw new Error('Repeated results page');
    }
}

export default function CategoryCity() {
    const { pathname, search } = useLocation();
    const params = new URLSearchParams(search);
    const fromPath = pathname.startsWith('/c/');
    let slug = params.get('slug');
    if (fromPath) {
        try { slug = decodeURIComponent(pathname.split('/')[2]); }
        catch { slug = ''; }
    }
    const parsed = parsePage(slug, params.get('category'), params.get('city'));
    const key = parsed?.slug;
    const redirect = !fromPath && !slug && !!key;
    useEffect(() => {
        if (redirect) window.location.replace('/c/' + encodeURIComponent(key));
    }, [redirect, key]);

    const pageQuery = useQuery({
        ...publicPageQuery(['category-city-meta', key], async () => {
            const pages = await base44.entities.CategoryCityPage.filter({ slug: key }, '-created_date', 1);
            if (!Array.isArray(pages)) throw new Error('Invalid category result');
            return pages[0] || null;
        }),
        enabled: !!key && !redirect
    });
    const pageData = parsed && { ...parsed, ...(pageQuery.data || {}) };
    const category = pageData?.category;
    const city = pageData?.city;
    const listing = useQuery({
        ...publicPageQuery(['category-city-cards', category], () => categoryBusinesses(category)),
        enabled: !!category && pageQuery.data !== undefined && !redirect
    });
    const businesses = useMemo(() => sortBusinessesImagesFirst(
        (listing.data || []).filter(b => businessMatchesCategoryCity(b, category, city))
    ), [listing.data, category, city]);
    const alternatives = useMemo(() => {
        if (businesses.length || !listing.data) return [];
        const parent = NEIGHBORHOOD_TO_CITY[city];
        return listing.data.filter(b => b.id && b.name)
            .sort((a, b) => parent ? Number(businessMatchesCategoryCity(b, category, parent))
                - Number(businessMatchesCategoryCity(a, category, parent)) : 0)
            .slice(0, 4);
    }, [businesses, listing.data, category, city]);
    const items = useMemo(() => businesses.map(b => ({
        name: b.name, path: createBusinessUrl(b.id, b.name)
    })), [businesses]);
    const ready = !!key && !redirect && pageQuery.data !== undefined && listing.data !== undefined;
    const failed = !ready && (pageQuery.isError || listing.isError);
    const notFound = !key;
    const isLoading = !notFound && !ready && !failed;
    const label = key ? category + ' ב' + city : 'העמוד לא נמצא';
    usePublicHead({
        title: pageData?.meta_title || label + ' | פרסום המונים',
        description: pageData?.meta_description || (key ? 'עסקים בתחום ' + label + ' בפרסום המונים.' : label),
        path: key ? '/c/' + encodeURIComponent(key) : pathname,
        indexable: ready ? listing.data.some(b => businessExplicitlyMatchesCategoryCity(b, category, city)) : undefined,
        items: ready ? items : undefined
    });
    if (failed) {
        const request = pageQuery.isError ? pageQuery : listing;
        return (
            <div dir="rtl" role="alert" className="flex flex-col items-center justify-center min-h-screen text-center p-6">
                <h2 className="font-bold text-xl mb-3">לא הצלחנו לטעון את העסקים כרגע</h2>
                <Button onClick={() => request.refetch()} disabled={request.isFetching}>נסו שוב</Button>
            </div>
        );
    }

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
                        {alternatives.length > 0 && (
                            <div className="mt-4">
                                <h3 className="font-bold mb-2">עסקים בתחום באזורים אחרים</h3>
                                <div className="flex flex-wrap justify-center gap-2">
                                    {alternatives.map(b => (
                                        <Link key={b.id} to={createBusinessUrl(b.id, b.name)}
                                            className="rounded-full bg-teal-50 text-teal-800 px-3 py-1.5 text-sm">
                                            {b.name}{b.locations?.length ? ' · ' + b.locations.slice(0, 2).join(', ') : ''}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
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