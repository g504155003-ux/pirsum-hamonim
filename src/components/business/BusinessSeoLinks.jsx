/**
 * BusinessSeoLinks
 * רכיב שמציג קישורים פנימיים מדף עסק SEO:
 * 1. דפי SEO נוספים של אותו עסק (קומבינציות עסק × קטגוריה × עיר)
 * 2. קישור לדף הקטגוריה×עיר הכללי (/c/:slug)
 * 3. עסקים אחרים באותו אזור וקטגוריה
 *
 * מטרה: לאפשר ל-Googlebot לגלות את כל דפי ה-SEO דרך crawling פנימי (Silo Structure).
 */
import { MAIN_CITIES, businessExplicitlyMatchesCategoryCity } from '@/lib/businessLocationUtils';
import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { MapPin, Building2, ArrowLeftRight } from 'lucide-react';

function makeCategoryCitySlug(category, city) {
    return `${category}-${city}`.replace(/\s+/g, '-').replace(/[^\u0590-\u05FFa-zA-Z0-9\-]/g, '');
}

// Pilot pages describe coverage without turning each area into a storefront.
export default function BusinessSeoLinks(props) {
    const { business, profile } = props;
    if (!profile || !business) return <OriginalLinks {...props} />;
    const links = new Map();
    const cities = profile.cities.filter(c => MAIN_CITIES.includes(c));
    const categories = (business.categories || []).filter(c => typeof c === 'string' && c.trim());
    const priority = c => profile.topic.includes(c) ? 0 : 1;
    for (const category of categories.sort((a,b) => priority(a) - priority(b))) {
        for (const city of cities) {
            if (!businessExplicitlyMatchesCategoryCity(business, category, city)) continue;
            const slug = makeCategoryCitySlug(category, city);
            if (slug.replace(/-/g, ' ') !== category + ' ' + city) continue;
            links.set(slug, category + ' ב' + city);
            if (links.size >= 6) break;
        }
        if (links.size >= 6) break;
    }
    return (
        <section dir="rtl" className="container mx-auto px-4 pb-12">
            <div className="max-w-4xl mx-auto bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                <h2 className="text-xl font-bold text-slate-900">{business.name} – {profile.topic}</h2>
                {profile.areas.length > 0 && <p className="mt-2 text-slate-700">אזורי פעילות: {profile.areas.join(' · ')}</p>}
                {links.size > 0 && <>
                    <h3 className="mt-5 font-bold">עסקים לפי תחום ועיר</h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {[...links].map(([slug, label]) => (
                            <Link key={slug} to={'/c/' + encodeURIComponent(slug)} className="rounded-xl bg-teal-50 text-teal-800 px-3 py-2 hover:underline">{label}</Link>
                        ))}
                    </div>
                </>}
            </div>
        </section>
    );
}

function OriginalLinks({ businessId, currentSlug, category, city, businessName }) {
    // Query 1: דפי SEO נוספים של אותו עסק
    const { data: seoPages = [] } = useQuery({
        queryKey: ['business-seo-links', businessId],
        queryFn: () => base44.entities.BusinessSeoPage.filter(
            { business_id: businessId, is_active: true },
            'category',
            500
        ),
        enabled: !!businessId,
        staleTime: 1000 * 60 * 10,
    });

    // Query 2: עסקים אחרים באותה קטגוריה×עיר
    const { data: nearbyBusinesses = [] } = useQuery({
        queryKey: ['nearby-businesses-seo', category, city, businessId],
        queryFn: async () => {
            const results = await base44.entities.BusinessSeoPage.filter(
                { category, city, is_active: true },
                'business_name',
                20
            );
            return (results || []).filter(p => p.business_id !== businessId);
        },
        enabled: !!category && !!city,
        staleTime: 1000 * 60 * 10,
    });

    const otherPages = seoPages.filter(p => p.slug !== currentSlug);

    // קבץ לפי קטגוריה
    const byCategory = otherPages.reduce((acc, p) => {
        if (!p.business_slug || !p.category || !p.city) return acc;
        if (!acc[p.category]) acc[p.category] = [];
        acc[p.category].push(p);
        return acc;
    }, {});

    const hasOtherAreas = otherPages.length > 0;
    const hasNearbyBusinesses = nearbyBusinesses.length > 0;

    if (!hasOtherAreas && !hasNearbyBusinesses && !category) return null;

    return (
        <section className="container mx-auto px-4 pb-12">
            <div className="max-w-4xl mx-auto bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100">
                <h2 className="text-xl md:text-2xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                    <MapPin className="w-5 h-5 md:w-6 md:h-6 text-teal-600" />
                    עוד באזור {city}
                </h2>

                <div className="space-y-8">
                    {/* קישור לדף הקטגוריה×עיר הכללי */}
                    {category && city && (
                        <div>
                            <h3 className="font-bold text-slate-800 mb-2 text-base md:text-lg flex items-center gap-2">
                                <ArrowLeftRight className="w-4 h-4 text-teal-600" />
                                כל העסקים בתחום {category} ב{city}
                            </h3>
                            <p className="text-slate-500 text-sm mb-3">
                                רוצים לראות את כל העסקים בתחום {category} ב{city}? לחצו לרשימה המלאה:
                            </p>
                            <Link
                                to={`/c/${encodeURIComponent(makeCategoryCitySlug(category, city))}`}
                                className="inline-flex items-center gap-1 bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors"
                            >
                                {category} ב{city} ←
                            </Link>
                        </div>
                    )}

                    {/* עסקים אחרים באותו אזור */}
                    {hasNearbyBusinesses && (
                        <div>
                            <h3 className="font-bold text-slate-800 mb-2 text-base md:text-lg flex items-center gap-2">
                                <Building2 className="w-4 h-4 text-teal-600" />
                                עסקים נוספים בתחום {category} ב{city}
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {nearbyBusinesses.slice(0, 10).map(p => {
                                    const bizSlug = encodeURIComponent((p.business_slug || '').trim());
                                    const catSlug = encodeURIComponent((p.category || '').trim().replace(/\s+/g, '-'));
                                    const citySlug = encodeURIComponent((p.city || '').trim().replace(/\s+/g, '-'));
                                    const href = `/${bizSlug}/${catSlug}/${citySlug}`;
                                    return (
                                        <Link
                                            key={p.id}
                                            to={href}
                                            className="bg-slate-50 hover:bg-teal-50 hover:text-teal-700 text-slate-700 px-3 py-1.5 rounded-lg text-sm font-medium border border-slate-200 hover:border-teal-200 transition-colors"
                                        >
                                            {p.business_name}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* אזורי שירות נוספים של העסק */}
                    {hasOtherAreas && (
                        <div>
                            <h3 className="font-bold text-slate-800 mb-2 text-base md:text-lg">
                                אזורי שירות נוספים של {businessName || 'העסק'}
                            </h3>
                            <p className="text-slate-500 text-sm mb-3">
                                דפים נוספים עם תכנים ייחודיים לאזורי שירות וקטגוריות נוספות:
                            </p>
                            <div className="space-y-5">
                                {Object.entries(byCategory).map(([cat, pages]) => (
                                    <div key={cat}>
                                        <h4 className="font-bold text-slate-700 mb-2 text-sm">{cat}</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {pages.map(p => {
                                                const bizSlug = encodeURIComponent((p.business_slug || '').trim());
                                                const catSlug = encodeURIComponent((p.category || '').trim().replace(/\s+/g, '-'));
                                                const citySlug = encodeURIComponent((p.city || '').trim().replace(/\s+/g, '-'));
                                                const href = `/${bizSlug}/${catSlug}/${citySlug}`;
                                                return (
                                                    <Link
                                                        key={p.id}
                                                        to={href}
                                                        className="bg-slate-50 hover:bg-teal-50 hover:text-teal-700 text-slate-700 px-3 py-1.5 rounded-lg text-sm font-medium border border-slate-200 hover:border-teal-200 transition-colors"
                                                    >
                                                        {cat} ב{p.city}
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}