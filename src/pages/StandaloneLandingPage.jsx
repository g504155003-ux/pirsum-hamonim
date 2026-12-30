import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import LandingPageRenderer from '@/components/landing/LandingPageRenderer';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { extractLandingPageIdFromSlug, createLandingPageSlug } from '@/lib/landingPageSlug';
import { createBusinessSlug } from '@/components/business/businessSlug';
import { extractSeoFromConfig, injectLandingPageSeo } from '@/lib/landingPageSeo';

export default function StandaloneLandingPage() {
    const { businessSlug: _businessSlug, pageSlug } = useParams();
    const landingPageId = extractLandingPageIdFromSlug(pageSlug);

    const { data, isLoading } = useQuery({
        queryKey: ['standalone-landing', landingPageId],
        queryFn: async () => {
            if (!landingPageId) return null;
            const pages = await base44.entities.LandingPage.filter({ id: landingPageId });
            const landingPage = pages[0];
            if (!landingPage) return null;
            const businesses = await base44.entities.Business.filter({ id: landingPage.business_id });
            return { landingPage, business: businesses[0] };
        },
        enabled: !!landingPageId,
        staleTime: 1000 * 60 * 5,
    });

    const landingPage = data?.landingPage;
    const business = data?.business;

    let config = null;
    if (landingPage?.config) {
        try { config = JSON.parse(landingPage.config); } catch { config = null; }
    }

    useEffect(() => {
        if (!landingPage?.config || !business || !landingPage) return;
        let parsed;
        try { parsed = JSON.parse(landingPage.config); } catch { return; }
        if (!parsed) return;
        const seoFields = { seo_title: landingPage.seo_title, seo_description: landingPage.seo_description, seo_image: landingPage.seo_image };
        const seo = extractSeoFromConfig(parsed, business, seoFields);
        const isIndexed = landingPage.is_indexed !== false;
        const robots = isIndexed ? 'index, follow' : 'noindex, nofollow';
        const bSlug = createBusinessSlug(business.id, business.name);
        const pSlug = createLandingPageSlug(landingPage.name, landingPage.id);
        const url = `${window.location.origin}/lp/${encodeURIComponent(bSlug)}/${encodeURIComponent(pSlug)}`;
        const cleanup = injectLandingPageSeo({ ...seo, url, robots });
        return cleanup;
    }, [landingPage, business]);

    if (isLoading || !landingPageId) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    if (!landingPage || !config) {
        return (
            <div className="min-h-screen bg-white flex flex-col items-center justify-center" dir="rtl">
                <div className="text-6xl mb-4">😕</div>
                <h2 className="text-2xl font-bold text-gray-700 mb-2">דף הנחיתה לא נמצא</h2>
                <Link to="/" className="mt-4 text-teal-600 hover:text-teal-700 font-bold">חזרה לדף הבית</Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white" dir="rtl">
            <LandingPageRenderer config={config} business={business} autoVideo />
            {/* כיתוב קבוע — לא ניתן להסרה על ידי המשתמש */}
            <footer className="text-center py-4 text-sm text-slate-500 bg-white border-t border-slate-100">
                נבנה על ידי האתר לפרסום עסקים חרדיים{' '}
                <Link to="/" className="font-bold text-teal-600 hover:text-teal-700 underline">
                    פרסום המונים
                </Link>
            </footer>
        </div>
    );
}