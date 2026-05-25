/**
 * BusinessClean — דף עסק בכתובת נקייה
 * נתיב: /b/:slug  (פורמט: שם-עסק-XXXXXX)
 */
import React, { useRef, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import BusinessDetails from '@/components/BusinessDetails';
import BusinessSeoLinks from '@/components/business/BusinessSeoLinks';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { extractShortIdFromSlug } from '@/components/business/businessSlug';
import { getBusinessByShortId } from '@/functions/getBusinessByShortId';

export default function BusinessClean() {
    const { slug } = useParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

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

    // ספירת צפיות
    const hasViewedRef = useRef(false);
    useEffect(() => {
        if (business && !hasViewedRef.current) {
            hasViewedRef.current = true;
            (async () => {
                try {
                    const currentUser = await base44.auth.me().catch(() => null);
                    if (!currentUser || currentUser.email !== business.created_by) {
                        queryClient.setQueryData(['business-clean', shortId], (old) =>
                            old ? { ...old, view_count: (old.view_count || 0) + 1 } : old
                        );
                        await base44.entities.Business.update(business.id, {
                            view_count: (business.view_count || 0) + 1
                        });
                    }
                } catch {}
            })();
        }
    }, [business]);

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

    return (
        <>
            <BusinessDetails business={business} onBack={() => navigate(-1)} />
            <BusinessSeoLinks businessId={business.id} />
        </>
    );
}