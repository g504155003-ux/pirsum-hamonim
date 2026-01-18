import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useLocation, useNavigate } from 'react-router-dom';
import BusinessDetails from '@/components/BusinessDetails';
import { Loader2 } from 'lucide-react';
import { createPageUrl } from '@/utils';

export default function BusinessPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const [business, setBusiness] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchBusiness = async () => {
            const urlParams = new URLSearchParams(location.search);
            const businessId = urlParams.get('id');

            if (!businessId) {
                setError('מזהה עסק חסר');
                setIsLoading(false);
                return;
            }

            try {
                setIsLoading(true);
                const businesses = await base44.entities.Business.filter({ id: businessId });
                
                if (!businesses || businesses.length === 0) {
                    setError('העסק לא נמצא');
                    setIsLoading(false);
                    return;
                }

                const foundBusiness = businesses[0];

                // טען את המשתמש הנוכחי כדי לבדוק אם הוא בעל העסק
                let currentUser = null;
                try {
                    currentUser = await base44.auth.me();
                } catch (error) {
                    currentUser = null;
                }

                // Don't increment view count if the business owner is viewing their own business
                const shouldIncrementViews = !currentUser || currentUser.email !== foundBusiness.created_by;

                if (shouldIncrementViews) {
                    try {
                        const newViewCount = (foundBusiness.view_count || 0) + 1;
                        await base44.entities.Business.update(foundBusiness.id, { view_count: newViewCount });
                        setBusiness({ ...foundBusiness, view_count: newViewCount });
                    } catch (updateError) {
                        console.error('Failed to update view count:', updateError);
                        setBusiness(foundBusiness);
                    }
                } else {
                    setBusiness(foundBusiness);
                }

                setIsLoading(false);
            } catch (err) {
                console.error('Failed to load business:', err);
                setError('שגיאה בטעינת העסק');
                setIsLoading(false);
            }
        };

        fetchBusiness();
    }, [location.search]);

    const handleBackToList = () => {
        navigate(createPageUrl('Home'));
    };

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-screen">
                <Loader2 className="h-16 w-16 animate-spin text-purple-500" />
            </div>
        );
    }

    if (error || !business) {
        return (
            <div className="flex flex-col justify-center items-center h-screen">
                <div className="text-6xl mb-4">😕</div>
                <h2 className="text-2xl font-bold text-gray-700 mb-2">{error || 'העסק לא נמצא'}</h2>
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