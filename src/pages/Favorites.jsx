import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import BusinessCard from '@/components/BusinessCard';
import BusinessDetails from '@/components/BusinessDetails';
import BusinessSinglePdfLayout from '@/components/BusinessSinglePdfLayout';
import { Button } from '@/components/ui/button';
import { Loader2, Heart, Download } from 'lucide-react';

export default function FavoritesPage() {
    const [selectedBusiness, setSelectedBusiness] = useState(null);
    const [isPrinting, setIsPrinting] = useState(false);

    useEffect(() => {
        if (isPrinting) {
            setTimeout(() => {
                window.print();
                setIsPrinting(false);
            }, 500);
        }
    }, [isPrinting]);

    const { data: user } = useQuery({
        queryKey: ['user-me'],
        queryFn: () => base44.auth.me(),
        staleTime: Infinity,
        retry: false
    });

    // קריאת מועדפים מה-DB
    const { data: userFavorites = [], isLoading: isFavoritesLoading } = useQuery({
        queryKey: ['userFavorites', user?.email],
        queryFn: () => base44.entities.Favorite.filter({ user_email: user.email }, undefined, 1000),
        enabled: !!user?.email,
        staleTime: 1000 * 60 * 2,
    });

    // קריאת עסקים לפי ה-IDs
    const favoriteBusinessIds = userFavorites.map(f => f.business_id);

    const { data: allActiveBusinesses = [], isLoading: isBusinessesLoading } = useQuery({
        queryKey: ['activeBusinesses'],
        queryFn: () => base44.entities.Business.filter({ is_active: true }),
        staleTime: 1000 * 60 * 5,
        enabled: favoriteBusinessIds.length > 0,
    });

    const isLoading = isFavoritesLoading || isBusinessesLoading;

    const favoriteBusinesses = allActiveBusinesses.filter(b => favoriteBusinessIds.includes(b.id));

    const handleViewBusiness = async (business) => {
        if (!business) return;
        
        try {
            const newViewCount = (business.view_count || 0) + 1;
            await base44.entities.Business.update(business.id, { view_count: newViewCount });
            setSelectedBusiness({ ...business, view_count: newViewCount });
        } catch (error) {
            console.error("Failed to update view count:", error);
            setSelectedBusiness(business);
        }
    };

    const handleBackToList = () => {
        setSelectedBusiness(null);
    };

    const handleDownloadPdf = () => {
        setIsPrinting(true);
    };

    if (isPrinting && selectedBusiness) {
        return <BusinessSinglePdfLayout business={selectedBusiness} />;
    }

    if (selectedBusiness) {
        return (
            <div>
                <div className="no-print container mx-auto pt-6 px-4">
                    <div className="flex justify-between items-center mb-4">
                        <Button variant="outline" onClick={handleBackToList}>← חזור למועדפים</Button>
                        <Button
                            onClick={handleDownloadPdf}
                            className="bg-teal-600 hover:bg-teal-700 text-white flex items-center gap-2"
                        >
                            <Download className="w-4 h-4" />
                            הורד דף עסק כ-PDF
                        </Button>
                    </div>
                </div>
                <BusinessDetails business={selectedBusiness} onBack={handleBackToList} />
            </div>
        );
    }

    return (
        <div className="container mx-auto py-12">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-4xl md:text-5xl font-extrabold text-gray-800 flex items-center gap-3">
                        <Heart className="w-10 h-10 text-red-500 fill-current" />
                        העסקים המועדפים שלי
                    </h1>
                    <p className="text-gray-600 mt-2">
                        {favoriteBusinesses.length > 0 
                            ? `יש לך ${favoriteBusinesses.length} עסקים מועדפים`
                            : 'טרם הוספת עסקים מועדפים'
                        }
                    </p>
                </div>
                

            </div>

            {isLoading ? (
                <div className="flex justify-center items-center h-40">
                    <Loader2 className="h-12 w-12 animate-spin text-purple-500" />
                </div>
            ) : favoriteBusinesses.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {favoriteBusinesses.map((business) => (
                        <BusinessCard
                            key={business.id}
                            business={business}
                            onViewBusiness={handleViewBusiness}
                        />
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 px-6 bg-white rounded-3xl shadow-xl">
                    <Heart className="w-24 h-24 mx-auto text-gray-300 mb-6" />
                    <h3 className="text-2xl font-bold text-gray-700 mb-4">אין עדיין עסקים מועדפים</h3>
                    <p className="text-gray-500 mb-6">
                        גלוש בעמוד הבית ולחץ על אייקון הלב כדי להוסיף עסקים למועדפים שלך
                    </p>
                    <a href="/" className="inline-block bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-bold transition-colors">
                        עבור לעמוד הבית
                    </a>
                </div>
            )}
        </div>
    );
}