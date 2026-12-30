/**
 * BusinessSeoPage — דף עסק SEO עם URL היררכי
 * נתיב: /:businessSlug/:categorySlug/:citySlug
 * דף עם תוכן ייחודי לכל שילוב עסק×קטגוריה×עיר (לא duplicate של דף העסק הרגיל)
 */
import React, { useEffect, useLayoutEffect } from 'react';
import { createBusinessUrl } from '@/components/business/businessSlug';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import BusinessDetails from '@/components/BusinessDetails';
import SeoLocalContent from '@/components/business/SeoLocalContent';
import BusinessSeoLinks from '@/components/business/BusinessSeoLinks';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

function decodeSlugPart(slug) {
    return (slug || '').replace(/-/g, ' ').trim();
}

export default function BusinessSeoPage() {
    const { businessSlug, categorySlug, citySlug } = useParams();
    const navigate = useNavigate();

    const businessNameRaw = decodeSlugPart(businessSlug);
    const categoryNameRaw = decodeSlugPart(categorySlug);
    const cityNameRaw = decodeSlugPart(citySlug);

    const { data: business, isLoading, error } = useQuery({
        queryKey: ['business-seo', businessSlug, categorySlug, citySlug],
        queryFn: async () => {
            // נחפש קודם ב-BusinessSeoPage לפי slug מדויק
            const fullSlug = `${businessSlug}/${categorySlug}/${citySlug}`;
            const pages = await base44.entities.BusinessSeoPage.filter({ slug: fullSlug }, undefined, 1).catch(() => []);
            
            if (pages && pages[0]) {
                // נמצאה רשומה - טען עסק לפי business_id
                const results = await base44.entities.Business.filter({ id: pages[0].business_id }, undefined, 1);
                if (results && results[0]) return { business: results[0], pageData: pages[0] };
            }

            // Fallback: חפש עסק לפי שם
            const all = await base44.entities.Business.filter({ is_active: true }, 'name', 500);
            const match = all.find(b => {
                // השווה slug שנוצר מהשם לפרמטר מה-URL
                const bSlug = (b.name || '').trim().replace(/\s+/g, '-');
                return bSlug === businessSlug || b.name.trim() === businessNameRaw;
            });

            if (!match) throw new Error('העסק לא נמצא');

            const h1 = `${match.name} - ${categoryNameRaw} ב${cityNameRaw}`;
            const metaTitle = `${match.name} | ${categoryNameRaw} ב${cityNameRaw} | פרסום המונים`;
            const metaDesc = `מחפשים ${categoryNameRaw} ב${cityNameRaw}? הכירו את ${match.name}. ${match.description ? match.description.substring(0, 100) : ''}`;

            return {
                business: match,
                pageData: {
                    h1_title: h1,
                    meta_title: metaTitle,
                    meta_description: metaDesc,
                    category: categoryNameRaw,
                    city: cityNameRaw,
                }
            };
        },
        staleTime: 1000 * 60 * 5,
        retry: false,
    });

    // Clear a stale SPA/self reference while resolving the business, never guess an ID.
    useLayoutEffect(() => {
        const current = business?.business;
        const tags = Array.from(document.head.querySelectorAll('link[rel="canonical"]'));
        if (!current?.id) {
            tags.forEach(t => t.remove());
            return;
        }
        const canonical = tags[0] || document.createElement('link');
        canonical.rel = 'canonical';
        canonical.href = 'https://pirsum-hamonim.com' + createBusinessUrl(current.id, current.name);
        if (!canonical.isConnected) document.head.appendChild(canonical);
        tags.slice(1).forEach(t => t.remove());
    }, [business?.business?.id, business?.business?.name, businessSlug, categorySlug, citySlug]);

    // Canonical: הדף ההיררכי /עסק/קטגוריה/עיר מציג את אותו עסק כמו /b/... ולכן מצביע ל-canonical של דף העסק הראשי
    // (BusinessDetails קובע אותו כברירת מחדל כשלא מועבר canonicalUrl) — כך גוגל מאחדת את האותות לדף אחד.

    useEffect(() => {
        if (!business?.pageData) return;
        const { pageData } = business;

        // עדכן רק meta title + description + og — ה-canonical מטופל ע"י BusinessDetails דרך prop
        // כדי למנוע race condition של דריסה הדדית בין שני useEffects
        const setTitle = () => { document.title = pageData.meta_title || pageData.h1_title; };
        const setMeta = (name, content) => {
            let tag = document.querySelector(`meta[name="${name}"]`);
            if (!tag) { tag = document.createElement('meta'); tag.name = name; document.head.appendChild(tag); }
            tag.content = content;
        };
        const setOg = (prop, content) => {
            let tag = document.querySelector(`meta[property="${prop}"]`);
            if (!tag) { tag = document.createElement('meta'); tag.setAttribute('property', prop); document.head.appendChild(tag); }
            tag.content = content;
        };

        // מיקרו-טיימאאוט כדי שה-useEffect של BusinessDetails ירוץ ראשון,
        // ואז נדרוס את ה-title/description עם הערכים הייחודיים של דף ה-SEO
        const timer = setTimeout(() => {
            setTitle();
            if (pageData.meta_description) setMeta('description', pageData.meta_description);
            setOg('og:title', pageData.meta_title || pageData.h1_title);
            if (pageData.meta_description) setOg('og:description', pageData.meta_description);
        }, 0);

        return () => clearTimeout(timer);
    }, [business, businessSlug, categorySlug, citySlug]);

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    if (error || !business?.business) {
        return (
            <div className="flex flex-col justify-center items-center h-screen">
                <div className="text-6xl mb-4">😕</div>
                <h2 className="text-2xl font-bold text-gray-700 mb-2">הדף לא נמצא</h2>
                <p className="text-slate-500 mb-4">{businessNameRaw} | {categoryNameRaw} | {cityNameRaw}</p>
                <button onClick={() => navigate('/')}
                    className="mt-4 bg-teal-600 hover:bg-teal-700 text-white px-6 py-3 rounded-xl font-bold transition-colors">
                    חזרה לדף הבית
                </button>
            </div>
        );
    }

    // הקטגוריה והעיר לרכיב התוכן הייחודי
    const seoCategory = business.pageData?.category || categoryNameRaw;
    const seoCity = business.pageData?.city || cityNameRaw;

    return (
        <>
            <BusinessDetails
                business={business.business}
                seoH1={business.pageData.h1_title}
                onBack={() => navigate(-1)}
            />
            {/* תוכן SEO ייחודי לשילוב הזה - מופיע רק בדפי /businessSlug/categorySlug/citySlug */}
            <SeoLocalContent
                business={business.business}
                category={seoCategory}
                city={seoCity}
            />
            {/* קישורים פנימיים לדפי SEO אחרים של אותו עסק - מאפשר crawling */}
            <BusinessSeoLinks
                businessId={business.business.id}
                currentSlug={`${businessSlug}/${categorySlug}/${citySlug}`}
                category={seoCategory}
                city={seoCity}
                businessName={business.business.name}
            />
        </>
    );
}