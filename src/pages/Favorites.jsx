import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import BusinessCard from '@/components/BusinessCard';
import BusinessDetails from '@/components/BusinessDetails';
import BusinessPdfLayout from '@/components/BusinessPdfLayout';
import { Button } from '@/components/ui/button';
import { Loader2, Heart, Download } from 'lucide-react';

export default function FavoritesPage() {
    const [favoriteBusinesses, setFavoriteBusinesses] = useState([]);
    const [allBusinesses, setAllBusinesses] = useState([]);
    const [selectedBusiness, setSelectedBusiness] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isPrinting, setIsPrinting] = useState(false);

    useEffect(() => {
        if (isPrinting) {
            setTimeout(() => {
                window.print();
                setIsPrinting(false);
            }, 500);
        }
    }, [isPrinting]);

    // טעינת כל העסקים ועדכון המועדפים
    useEffect(() => {
        const fetchBusinesses = async () => {
            setIsLoading(true);
            try {
                const activeBusinesses = await base44.entities.Business.filter({ is_active: true }).catch(() => []);
                const safeActiveBusinesses = (Array.isArray(activeBusinesses) ? activeBusinesses : [])
                    .filter(b => b && typeof b === 'object');
                
                setAllBusinesses(safeActiveBusinesses);
                
                // טעינת רשימת המועדפים מה-localStorage
                const favoriteIds = JSON.parse(localStorage.getItem('favoritesBusinesses') || '[]');
                
                // סינון העסקים לפי המועדפים
                const favorites = safeActiveBusinesses.filter(business => 
                    favoriteIds.includes(business.id)
                );
                
                setFavoriteBusinesses(favorites);
            } catch (error) {
                console.error("Failed to fetch businesses:", error);
                setFavoriteBusinesses([]);
                setAllBusinesses([]);
            } finally {
                setIsLoading(false);
            }
        };

        fetchBusinesses();
        
        // האזנה לשינויים ב-localStorage (כשמוסיפים/מסירים מועדפים מעמודים אחרים)
        const handleStorageChange = () => {
            fetchBusinesses();
        };
        
        window.addEventListener('storage', handleStorageChange);
        
        // גם האזנה לאירועים מותאמים אישית (כשמשנים באותו טאב)
        window.addEventListener('favoritesChanged', handleStorageChange);
        
        return () => {
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener('favoritesChanged', handleStorageChange);
        };
    }, []);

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

    if (isPrinting) {
        return <BusinessPdfLayout 
            businesses={favoriteBusinesses}
            filters={{ searchTerm: '', selectedCities: [], selectedCategories: [] }}
            sortOption="recipients"
            title="העסקים המועדפים שלי"
        />;
    }

    if (selectedBusiness) {
        return <BusinessDetails business={selectedBusiness} onBack={handleBackToList} />;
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
                
                {favoriteBusinesses.length > 0 && (
                    <Button
                        onClick={handleDownloadPdf}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg"
                    >
                        <Download className="w-5 h-5" />
                        הורד כ-PDF
                    </Button>
                )}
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