/**
 * BusinessSeoPage — דף עסק SEO עם URL היררכי
 * נתיב: /:businessSlug/:categorySlug/:citySlug
 */
import React, { useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import BusinessDetails from '@/components/BusinessDetails';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function BusinessSeoPage() {
    const { businessSlug, categorySlug, citySlug } = useParams();
    const navigate = useNavigate();

    const fullSlug = `${businessSlug}/${categorySlug}/${citySlug}`;

    const { data: pageData, isLoading: isLoadingPage } = useQuery({
        queryKey: ['business-seo-page', fullSlug],
        queryFn: async () => {
            const pages = await base44.entities.BusinessSeoPage.filter({ slug: fullSlug }, undefined, 1);
            if (!pages || !pages[0]) throw new Error('דף לא נמצא');
            return pages[0];
        },
        staleTime: 1000 * 60 * 5,
    });

    const { data: business, isLoading: isLoadingBusiness } = useQuery({
        queryKey: ['business', pageData?.business_id],
        queryFn: async () => {
            const results = await base44.entities.Business.filter({ id: pageData.business_id }, undefined, 1);
            if (!results || !results[0]) throw new Error('העסק לא נמצא');
            return results[0];
        },
        enabled: !!pageData?.business_id,
        staleTime: 1000 * 60 * 5,
    });

    // SEO meta tags override
    useEffect(() => {
        if (!pageData) return;
        document.title = pageData.meta_title || pageData.h1_title;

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
        const setLink = (rel, href) => {
            let tag = document.querySelector(`link[rel="${rel}"]`);
            if (!tag) { tag = document.createElement('link'); tag.rel = rel; document.head.appendChild(tag); }
            tag.href = href;
        };

        if (pageData.meta_description) setMeta('description', pageData.meta_description);
        setOg('og:title', pageData.meta_title || pageData.h1_title);
        if (pageData.meta_description) setOg('og:description', pageData.meta_description);
        setLink('canonical', `https://pirsum-hamonim.com/${encodeURIComponent(businessSlug)}/${encodeURIComponent(categorySlug)}/${encodeURIComponent(citySlug)}`);
    }, [pageData]);

    const isLoading = isLoadingPage || isLoadingBusiness;

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    if (!pageData || !business) {
        return (
            <div className="flex flex-col justify-center items-center h-screen">
                <div className="text-6xl mb-4">😕</div>
                <h2 className="text-2xl font-bold text-gray-700 mb-2">הדף לא נמצא</h2>
                <button onClick={() => navigate('/')}
                    className="mt-4 bg-teal-600 hover:bg-teal-700 text-white px-6 py-3 rounded-xl font-bold transition-colors">
                    חזרה לדף הבית
                </button>
            </div>
        );
    }

    // Override h1 with the SEO-specific title
    const businessWithSeoH1 = {
        ...business,
        _seoH1: pageData.h1_title
    };

    return <BusinessDetails business={businessWithSeoH1} seoH1={pageData.h1_title} onBack={() => navigate(-1)} />;
}