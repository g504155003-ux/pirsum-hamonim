import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import BusinessDetails from '@/components/BusinessDetails';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { createPageUrl } from '@/utils';
import { extractIdFromSlug } from '@/components/business/businessSlug';

export default function BusinessPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const urlParams = new URLSearchParams(location.search);

    // Support both new slug format (?slug=...) and old format (?id=...)
    const slug = urlParams.get('slug');
    const businessId = slug ? extractIdFromSlug(slug) : urlParams.get('id');

    const queryClient = useQueryClient();

    const { data: business, isLoading, error: queryError } = useQuery({
        queryKey: ['business', businessId],
        queryFn: async () => {
            if (!businessId) throw new Error('מזהה עסק חסר');
            const businesses = await base44.entities.Business.filter({ id: businessId });
            if (!businesses || businesses.length === 0) throw new Error('העסק לא נמצא');
            return businesses[0];
        },
        enabled: !!businessId,
        staleTime: 1000 * 60 * 5, // Cache for 5 minutes
    });

    // View Count Logic
    const hasViewedRef = useRef(false);

    useEffect(() => {
        if (business && businessId && !hasViewedRef.current) {
            hasViewedRef.current = true;
            const incrementView = async () => {
                try {
                    const currentUser = await base44.auth.me().catch(() => null);
                    // Don't increment view count if the business owner is viewing their own business
                    if (!currentUser || currentUser.email !== business.created_by) {
                        // Optimistically update the cache to avoid re-fetching
                        queryClient.setQueryData(['business', businessId], (oldData) => {
                            if (!oldData) return oldData;
                            return { ...oldData, view_count: (oldData.view_count || 0) + 1 };
                        });
                        
                        await base44.entities.Business.update(businessId, { view_count: (business.view_count || 0) + 1 });
                    }
                } catch (err) {
                    console.error('Failed to update view count:', err);
                }
            };
            incrementView();
        }
    }, [business, businessId]);

    const handleBackToList = () => {
        navigate(-1); // Go back to previous page with filters intact
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
                <LoadingSpinner size="lg" />
            </div>
        );
    }

    if (!business) {
        return null;
    }

    const error = queryError ? (queryError.message || 'שגיאה בטעינת העסק') : null;

    if (error) {
        return (
            <div className="flex flex-col justify-center items-center h-screen">
                <div className="text-6xl mb-4">😕</div>
                <h2 className="text-2xl font-bold text-gray-700 mb-2">{error}</h2>
                <button 
                    onClick={handleBackToList}
                    className="mt-4 bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-bold transition-colors"
                >
                    חזרה לדף הבית
                </button>
            </div>
        );
    }

    return <BusinessDetails business={business} onBack={handleBackToList} />;
}