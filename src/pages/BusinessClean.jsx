/**
 * BusinessClean — דף עסק בכתובת נקייה
 * נתיב: /b/:slug  (פורמט: שם-עסק-XXXXXX)
 */
import { localProfile } from '@/lib/localSearchPilot';
import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { recordViewCount } from '@/functions/recordViewCount';
import BusinessDetails from '@/components/BusinessDetails';
import BusinessSeoLinks from '@/components/business/BusinessSeoLinks';
import LandingPageRenderer from '@/components/landing/LandingPageRenderer';
import BusinessTemplatePage, { isNewTemplate } from '@/components/business-templates/BusinessTemplatePage';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { usePublicHead, retryPublicPage } from '@/lib/publicPageSeo';
import { createBusinessUrl, extractShortIdFromSlug } from '@/components/business/businessSlug';
import { getBusinessByShortId } from '@/functions/getBusinessByShortId';

export default function BusinessClean() {
    const { slug } = useParams();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    let shortId;
    try { shortId = extractShortIdFromSlug(slug)?.toLowerCase(); } catch { shortId = null; }

    const { data: business, isLoading, error, refetch, isFetching } = useQuery({
        queryKey: ['business-clean', shortId, shortId?.length === 6 ? slug : null],
        queryFn: async () => {
            if (!shortId) throw new Error('כתובת עסק לא תקינה');
            const res = await getBusinessByShortId({ short_id: shortId, slug });
            const found = res?.data?.business || res?.business;
            if (!found?.id || !found.id.startsWith(shortId)) throw new Error('Invalid business response');
            return found;
        },
        enabled: !!shortId,
        staleTime: 1000 * 60 * 5,
        retry: retryPublicPage,
    });

    const label = (slug || '').replace(/-?[a-f0-9]{6,8}$/i, '').replace(/-/g, ' ').trim();
    const name = business?.name || label || 'עסק';
    const missing = !shortId || error?.notFound || error?.response?.status === 404 || error?.status === 404;
    const pilot = localProfile(business);
    usePublicHead({
        title: pilot?.title || business?.seo_title || business?.name || name + ' | פרסום המונים',
        description: pilot?.description || business?.seo_description || business?.description?.slice(0, 160) || 'כל הפרטים על ' + name + ' בפרסום המונים.',
        path: business ? createBusinessUrl(business.id, business.name) : window.location.pathname,
        indexable: business ? true : undefined
    });

    const { data: activeLandingPage } = useQuery({
        queryKey: ['active-landing-page', business?.id],
        queryFn: async () => {
            if (!business?.id) return null;
            const pages = await base44.entities.LandingPage.filter({ business_id: business.id, is_active: true });
            return pages[0] || null;
        },
        enabled: !!business?.id,
        staleTime: 1000 * 60,
    });

    const hasLandingPage = !!(activeLandingPage?.config || (business?.is_landing_page_active && business?.landing_page_config));

    // כשדף נחיתה פעיל מוצג במקום דף העסק — נספור צפייה למדדי העסק (זהה ל-BusinessDetails)
    useEffect(() => {
        if (!business?.id || !hasLandingPage) return;
        const countView = async () => {
            try {
                const stored = JSON.parse(localStorage.getItem('owned_business_ids') || '[]');
                if (stored.includes(business.id)) return;
            } catch {}

            let fingerprint = null;
            try {
                const FingerprintJS = await import('@fingerprintjs/fingerprintjs');
                const fp = await FingerprintJS.load();
                const result = await fp.get();
                fingerprint = result.visitorId;
            } catch {}

            try {
                await recordViewCount({ businessId: business.id, fingerprint });
            } catch {}
        };
        countView();
    }, [business?.id, hasLandingPage]);

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    if (!business) {
        const notFound = missing;
        return (
            <div className="flex flex-col justify-center items-center h-screen px-4 text-center">
                <div className="text-6xl mb-4">{notFound ? '😕' : '⏳'}</div>
                <h2 className="text-2xl font-bold text-gray-700 mb-2">
                    {notFound ? 'העסק לא נמצא' : 'לא הצלחנו לטעון את העסק'}
                </h2>
                <p className="text-gray-500 mb-6 max-w-md">
                    {notFound
                        ? 'ייתכן שהקישור שגוי או שהעסק הוסר מהאתר.'
                        : 'משהו נתקע לרגע בדרך. נסו שוב, ואם התקלה נמשכת חזרו מאוחר יותר.'}
                </p>
                <div className="flex flex-wrap gap-3 justify-center">
                    {!notFound && (
                        <button onClick={() => refetch()} disabled={isFetching}
                            className="bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white px-6 py-3 rounded-xl font-bold transition-colors">
                            {isFetching ? 'טוען…' : 'נסו שוב'}
                        </button>
                    )}
                    <button onClick={() => navigate('/')}
                        className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-6 py-3 rounded-xl font-bold transition-colors">
                        חזרה לדף הבית
                    </button>
                </div>
            </div>
        );
    }

    let landingConfig = null;
    if (activeLandingPage?.config) {
        try { landingConfig = JSON.parse(activeLandingPage.config); } catch { landingConfig = null; }
    } else if (business.is_landing_page_active && business.landing_page_config) {
        try { landingConfig = JSON.parse(business.landing_page_config); } catch { landingConfig = null; }
    }

    // ?template=service_a|service_b|products_a|products_b|classic previews a template without saving it
    const previewTemplate = searchParams.get('template');
    const template = (isNewTemplate(previewTemplate) || previewTemplate === 'classic') ? previewTemplate : business.page_template;

    return (
        <>
            {landingConfig ? (
                <LandingPageRenderer config={landingConfig} business={business} autoVideo />
            ) : isNewTemplate(template) ? (
                <BusinessTemplatePage business={business} template={template} />
            ) : (
                <BusinessDetails key={business.id} business={business} onBack={() => navigate(-1)} />
            )}
            <BusinessSeoLinks businessId={business.id} profile={pilot} business={business} />
        </>
    );
}