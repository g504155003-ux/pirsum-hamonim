import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import LandingPageRenderer from '@/components/landing/LandingPageRenderer';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function StandaloneLandingPage() {
    const { landingPageId } = useParams();

    const { data, isLoading } = useQuery({
        queryKey: ['standalone-landing', landingPageId],
        queryFn: async () => {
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

    if (isLoading) {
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
            <LandingPageRenderer config={config} business={business} />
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