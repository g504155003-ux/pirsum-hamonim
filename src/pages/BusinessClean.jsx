/**
 * BusinessClean — דף עסק בכתובת נקייה
 * נתיב: /b/:slug  (פורמט: שם-עסק-XXXXXX)
 */
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import BusinessDetails from '@/components/BusinessDetails';
import BusinessSeoLinks from '@/components/business/BusinessSeoLinks';
import LandingPageRenderer from '@/components/landing/LandingPageRenderer';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { extractShortIdFromSlug } from '@/components/business/businessSlug';
import { getBusinessByShortId } from '@/functions/getBusinessByShortId';

export default function BusinessClean() {
    const { slug } = useParams();
    const navigate = useNavigate();
    const shortId = extractShortIdFromSlug(slug);

    const { data: business, isLoading, error } = useQuery({
        queryKey: ['business-clean', shortId],
        queryFn: async () => {
            if (!shortId) throw new Error('כתובת עסק לא תקינה');
            const res = await getBusinessByShortId({ short_id: shortId });
            if (!res?.data?.business) throw new Error('העסק לא נמצא');
            return res.data.business;
        },
        enabled: !!shortId,
        staleTime: 1000 * 60 * 5,
    });

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    if (error || !business) {
        return (
            <div className="flex flex-col justify-center items-center h-screen">
                <div className="text-6xl mb-4">😕</div>
                <h2 className="text-2xl font-bold text-gray-700 mb-2">
                    {error?.message || 'העסק לא נמצא'}
                </h2>
                <button onClick={() => navigate('/')}
                    className="mt-4 bg-teal-600 hover:bg-teal-700 text-white px-6 py-3 rounded-xl font-bold transition-colors">
                    חזרה לדף הבית
                </button>
            </div>
        );
    }

    const hasLandingPage = business.is_landing_page_active && business.landing_page_config;
    let landingConfig = null;
    if (hasLandingPage) {
        try { landingConfig = JSON.parse(business.landing_page_config); } catch { landingConfig = null; }
    }

    return (
        <>
            {landingConfig ? (
                <LandingPageRenderer config={landingConfig} business={business} />
            ) : (
                <BusinessDetails business={business} onBack={() => navigate(-1)} />
            )}
            <BusinessSeoLinks businessId={business.id} />
        </>
    );
}